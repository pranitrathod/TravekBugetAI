package in.travelbudget;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.kafka.KafkaException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler({AnalysisUnavailable.class, DataAccessException.class, KafkaException.class,
            org.apache.kafka.common.KafkaException.class})
    ProblemDetail temporarilyUnavailable() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "Scenario analysis is temporarily unavailable. Your estimate is still available.");
    }
}
