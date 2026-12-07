# TravelBudget AI
An Angular and Java 21 trip planner for Goa, Jaipur and Munnar. Enter a group budget in INR and compare local trip costs. Saved plans stay on the visitor’s device. All rates are illustrative. Intercity fares are excluded.

## Run the complete stack
Run `docker build -t travelbudget .` then `docker run --rm -p 8080:8080 travelbudget`. Open http://localhost:8080. The image builds the Angular client, executes the Java tests, and starts Spring Boot, Apache Kafka in KRaft mode, and Redis. Only HTTP is exposed. Redis and Kafka use loopback.

## Follow a request
1. Angular posts a validated trip to `/api/estimate`. BudgetPlanner computes whole-rupee costs using room nights, guest days and a rounded contingency. This endpoint stays independent of the broker and cache.
2. Angular posts the same input to `/api/analyses`. A versioned Redis key identifies equivalent trips. On a cache miss the API waits for Kafka acknowledgement before returning a ticket.
3. A consumer enumerates destination swaps and shorter stays. ScenarioAdvisor ranks feasible savings. Duplicate deliveries overwrite the same Redis key. Each result expires after six hours. The frontend polls the ticket with a bounded retry window.
4. A broker or cache outage produces an HTTP problem response. Visitors can still view and save a successful estimate.

The advisor is an explainable constraint-based search over itinerary alternatives. It does not call a language model or quote live booking prices. No travel PII is required.

## Engineering decisions
BudgetPlanner owns pricing. ScenarioAdvisor owns ranking. PlanController depends on AnalysisQueue and AnalysisCache interfaces. Concrete Kafka and Redis adapters own transport and expiry. The Spring validation layer enforces input limits and the error advice translates dependency failures into HTTP 503. Published events carry only normalized inputs.

## Deployment boundaries
The free showcase co-locates the broker, cache and application. A restart can discard pending analyses; recalculation recreates them. For a production rollout, supply independently managed Kafka and Redis endpoints with authentication, add replicated storage, monitoring, abuse controls and load testing against a target SLO. Saved trips currently have device-local scope.

## Destination matching
The Java API also trains a small multinomial naive Bayes classifier at startup on labelled travel-interest phrases. It uses add-one smoothing, ignores unknown terms, and returns matching words with its suggestion. This makes the suggestion interpretable without API keys. Its narrow training vocabulary limits coverage. The classifier never determines a monetary amount.
