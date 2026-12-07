package in.travelbudget;

class AnalysisUnavailable extends RuntimeException {
    AnalysisUnavailable(Throwable cause) {
        super("Scenario analysis is temporarily unavailable", cause);
    }
}
