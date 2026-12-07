package in.travelbudget;

import java.util.Optional;

interface AnalysisCache {
    Optional<String> read(String key);
    void store(String key, String analysis);
}
