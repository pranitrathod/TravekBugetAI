package in.travelbudget;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class PlanController {
    record Quote(Estimate costs, int total) {}
    record Ticket(String key) {}

    private final BudgetPlanner planner;
    private final AnalysisQueue queue;
    private final AnalysisCache cache;

    PlanController(BudgetPlanner planner, AnalysisQueue queue, AnalysisCache cache) {
        this.planner = planner;
        this.queue = queue;
        this.cache = cache;
    }

    @GetMapping("/health")
    String health() {
        return "ready";
    }

    @PostMapping("/estimate")
    Quote estimate(@Valid @RequestBody Trip trip) {
        Estimate costs = planner.estimate(trip);
        return new Quote(costs, costs.total());
    }

    @PostMapping("/analyses")
    ResponseEntity<Ticket> analyse(@Valid @RequestBody Trip trip) {
        String input = String.join("/", trip.destination().name(), String.valueOf(trip.nights()),
                String.valueOf(trip.people()), String.valueOf(trip.budget()));
        String key = UUID.nameUUIDFromBytes(input.getBytes(StandardCharsets.UTF_8)).toString();
        if (cache.read(key).isEmpty()) {
            queue.submit(key, trip);
        }
        return ResponseEntity.accepted().body(new Ticket(key));
    }

    @GetMapping(value = "/analyses/{key}", produces = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<String> results(@PathVariable @Pattern(regexp = "[0-9a-f-]{36}") String key) {
        return cache.read(key).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.accepted().build());
    }
}
