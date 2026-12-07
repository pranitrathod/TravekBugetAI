package in.travelbudget;

import java.time.Duration;
import java.util.Optional;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Repository;

@Repository
class RedisAnalysisCache implements AnalysisCache {
    private final StringRedisTemplate redis;

    RedisAnalysisCache(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public Optional<String> read(String key) {
        return Optional.ofNullable(redis.opsForValue().get("insights:v1:" + key));
    }

    public void store(String key, String analysis) {
        redis.opsForValue().set("insights:v1:" + key, analysis, Duration.ofHours(6));
    }
}
