package in.travelbudget;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ScenarioAdvisor {
    private final BudgetPlanner planner;

    public ScenarioAdvisor(BudgetPlanner planner) {
        this.planner = planner;
    }

    public List<Recommendation> compare(Trip trip) {
        int original = planner.estimate(trip).total();
        List<Recommendation> options = new ArrayList<>();
        for (Destination place : Destination.values()) {
            if (place != trip.destination()) {
                add(options, trip, place, trip.nights(), "Visit " + place.name(), original);
            }
        }
        if (trip.nights() > 1) {
            add(options, trip, trip.destination(), trip.nights() - 1, "Stay one fewer night", original);
        }
        return options.stream()
                .sorted(Comparator.comparingInt(Recommendation::saving).reversed())
                .toList();
    }

    private void add(List<Recommendation> options, Trip trip, Destination place,
                     int nights, String change, int original) {
        int total = planner.estimate(new Trip(place, nights, trip.people(), trip.budget())).total();
        if (total < original) {
            options.add(new Recommendation(change, total, original - total, total <= trip.budget()));
        }
    }
}
