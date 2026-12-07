FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY package*.json ./
RUN npm ci
COPY frontend frontend
COPY build.mjs .
RUN node build.mjs

FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /src
COPY backend/pom.xml .
COPY backend/src src
COPY --from=ui /ui/dist src/main/resources/static
RUN mvn -B package

FROM apache/kafka:3.9.1 AS broker
FROM eclipse-temurin:21-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends redis-server && rm -rf /var/lib/apt/lists/* && useradd -m planner
WORKDIR /app
COPY --from=broker /opt/kafka /opt/kafka
COPY --from=api /src/target/planner-1.0.0.jar /app/planner.jar
COPY infra/ /app/
RUN /opt/kafka/bin/kafka-storage.sh format --cluster-id MkU3OEVBNTcwNTJENDM2Qk --config /app/kraft.properties && mv /tmp/travel-kraft /app/empty-kraft-log
USER planner
EXPOSE 8080
ENTRYPOINT ["bash","/app/start.sh"]
