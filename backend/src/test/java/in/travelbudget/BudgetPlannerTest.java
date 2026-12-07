package in.travelbudget;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class BudgetPlannerTest {
    private final BudgetPlanner planner = new BudgetPlanner();
    private final ScenarioAdvisor advisor = new ScenarioAdvisor(planner);

    @Test
    void twoGuestsShareOneRoomAndEatOnDepartureDay() {
        Estimate quote = planner.estimate(new Trip(Destination.GOA, 3, 2, 25000));
        assertEquals(new Estimate(6900, 5200, 2800, 3200, 1810), quote);
        assertEquals(19910, quote.total());
    }

    @Test
    void thirdGuestRequiresAnotherRoom() {
        assertEquals(13800, planner.estimate(new Trip(Destination.GOA, 3, 3, 25000)).stay());
    }

    @Test
    void highestSavingIsFirstAndBudgetIsRespected() {
        var options = advisor.compare(new Trip(Destination.GOA, 3, 2, 14500));
        assertEquals("Stay one fewer night", options.getFirst().change());
        assertTrue(options.getFirst().withinBudget());
        assertTrue(options.getFirst().saving() >= options.getLast().saving());
    }

    @Test
    void cheapestOneNightTripHasNoCheaperScenario() {
        assertTrue(advisor.compare(new Trip(Destination.JAIPUR, 1, 1, 100)).isEmpty());
    }
}
