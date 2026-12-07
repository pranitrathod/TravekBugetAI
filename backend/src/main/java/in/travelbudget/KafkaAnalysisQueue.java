package in.travelbudget;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
class KafkaAnalysisQueue implements AnalysisQueue {
    static final String TOPIC = "travel-scenarios-v1";
    record Job(String key, Trip trip) {}

    private final KafkaTemplate<String, String> kafka;
    private final ObjectMapper json;
    private final ScenarioAdvisor advisor;
    private final AnalysisCache cache;

    KafkaAnalysisQueue(KafkaTemplate<String, String> kafka, ObjectMapper json,
                       ScenarioAdvisor advisor, AnalysisCache cache) {
        this.kafka = kafka;
        this.json = json;
        this.advisor = advisor;
        this.cache = cache;
    }

    public void submit(String key, Trip trip) {
        try {
            String payload = json.writeValueAsString(new Job(key, trip));
            kafka.send(TOPIC, key, payload).get(3, TimeUnit.SECONDS);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new AnalysisUnavailable(interrupted);
        } catch (ExecutionException | TimeoutException failure) {
            throw new AnalysisUnavailable(failure);
        } catch (JsonProcessingException invalidEvent) {
            throw new IllegalStateException("Cannot encode scenario request", invalidEvent);
        }
    }

    @KafkaListener(topics = TOPIC)
    void consume(String payload) throws JsonProcessingException {
        Job job = json.readValue(payload, Job.class);
        cache.store(job.key(), json.writeValueAsString(advisor.compare(job.trip())));
    }
}
