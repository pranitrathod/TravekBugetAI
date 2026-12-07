package in.travelbudget;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class MatchController {
    record Brief(@NotBlank @Size(max = 240) String text) {}
    private final DestinationMatcher matcher;

    MatchController(DestinationMatcher matcher) {
        this.matcher = matcher;
    }

    @PostMapping("/api/match")
    DestinationMatcher.Match suggest(@Valid @RequestBody Brief brief) {
        return matcher.match(brief.text());
    }
}
