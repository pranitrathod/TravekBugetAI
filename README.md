# TravelBudget AI

TravelBudget AI helps a group decide where to go and how long to stay within a rupee budget. Compare Goa, Jaipur and Munnar, or describe your interests and let the app suggest a destination. Each estimate shows accommodation, meals, local transport, activities and a 10% contingency. Prices are illustrative and exclude travel to the destination.

[Open the live planner](https://travelbudget-ai-pranit.onrender.com/)

**Try it:** Two travellers spending three nights in Goa get an estimate of **₹19,910**. Keeping the destination and shortening the stay by one night brings it to **₹14,300**, a saving of **₹5,610**.

## Architecture

```mermaid
flowchart TD
    UI["Angular trip planner"] --> API["Java 21 · Spring Boot API"]
    API -->|Calculate costs| Budget["BudgetPlanner"]
    API -->|Match interests| Model["Naive Bayes classifier"]
    API -->|Look up alternatives| Cache[(Redis)]
    API -->|Queue a cache miss| Broker[Apache Kafka]
    Broker --> Advisor["ScenarioAdvisor consumer"]
    Advisor -->|Reuse pricing rules| Budget
    Advisor -->|Cache ranked savings| Cache
```

- **Budget estimates** return synchronously. The pricing service accounts for shared rooms and includes the departure day when calculating meals and local travel. Estimates remain available during a Kafka or Redis outage.
- **Savings comparisons** run asynchronously. On a cache miss, the API publishes the trip to Kafka and returns a ticket. The consumer prices shorter stays and destination swaps, ranks them by savings and writes the result to Redis for six hours. Angular polls for the result. Reprocessing the same trip writes to the same cache key.
- **Destination matching** runs locally in Java. A small classifier trained on labelled phrases maps interests such as “tea gardens and misty hills” to Munnar and shows the words behind its suggestion.

## Run locally

```bash
docker build -t travelbudget-ai .
docker run --rm -p 8080:8080 travelbudget-ai
```

Open [localhost:8080](http://localhost:8080). The Docker build runs the Java tests and packages the Angular client. The Render portfolio deployment runs Spring Boot, Kafka and Redis on one free instance. Saved trips stay in the visitor’s browser. Pending comparisons can be regenerated after a restart.

Developed by Pranit.
