package in.travelbudget;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

/** Multinomial naive Bayes with equal class priors and add-one smoothing. */
@Service
class DestinationMatcher {
    private final Map<Destination, Map<String, Integer>> counts = new EnumMap<>(Destination.class);
    private final Map<Destination, Integer> totals = new EnumMap<>(Destination.class);
    private final Set<String> vocabulary = new HashSet<>();

    DestinationMatcher() {
        train(Destination.GOA, List.of("sunset beach walks", "surf and swim in the sea",
                "coastal village with seafood", "beaches nightlife and cafes", "ocean water sports"));
        train(Destination.JAIPUR, List.of("visit historic forts", "palace architecture and museums",
                "royal heritage city", "markets shopping textiles and crafts", "fort palaces history"));
        train(Destination.MUNNAR, List.of("tea plantations and misty hills", "hike mountain trails",
                "cool weather and waterfalls", "green valleys nature and wildlife", "trek through hill gardens"));
    }

    record Match(Destination destination, List<String> terms) {}

    Match match(String brief) {
        List<String> terms = tokens(brief).stream().filter(vocabulary::contains).toList();
        if (terms.isEmpty()) return new Match(null, List.of());
        Destination best = null;
        double bestScore = Double.NEGATIVE_INFINITY;
        for (Destination place : Destination.values()) {
            var frequencies = counts.get(place);
            double denominator = totals.get(place) + vocabulary.size();
            double score = terms.stream().mapToDouble(word ->
                    Math.log((frequencies.getOrDefault(word, 0) + 1) / denominator)).sum();
            if (score > bestScore) {
                best = place;
                bestScore = score;
            }
        }
        return new Match(best, terms.stream().filter(counts.get(best)::containsKey).distinct().toList());
    }

    private void train(Destination place, List<String> examples) {
        Map<String, Integer> frequencies = new HashMap<>();
        var words = tokens(String.join(" ", examples));
        for (String word : words) frequencies.merge(word, 1, Integer::sum);
        counts.put(place, frequencies);
        totals.put(place, words.size());
        vocabulary.addAll(words);
    }

    private List<String> tokens(String text) {
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^a-z]+"))
                .filter(word -> word.length() > 2 && !Set.of("and", "the", "with", "through").contains(word))
                .toList();
    }
}
