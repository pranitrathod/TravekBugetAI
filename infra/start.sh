#!/usr/bin/env bash
set -euo pipefail

# The single-instance showcase binds both dependencies to loopback.
# Assign external endpoints to run the API against independently managed services.
children=()
shutdown() {
  for child in "${children[@]}"; do kill -TERM "$child" 2>/dev/null || true; done
}
trap shutdown EXIT
trap 'exit 0' TERM INT

if [[ -z "${REDIS_URL:-}" ]]; then
  redis-server --bind 127.0.0.1 --save "" --appendonly no --maxmemory 12mb --maxmemory-policy allkeys-lru &
  children+=("$!")
fi
if [[ -z "${KAFKA_BOOTSTRAP_SERVERS:-}" ]]; then
  export KAFKA_HEAP_OPTS="-Xms48m -Xmx96m"
  export KAFKA_JVM_PERFORMANCE_OPTS="-XX:+TieredCompilation -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:MaxDirectMemorySize=32m -Xss384k"
  export LOG_DIR=/tmp/travel-kafka-logs
  if [[ ! -f /tmp/travel-kraft/meta.properties ]]; then
    cp -R /app/empty-kraft-log /tmp/travel-kraft
  fi
  /opt/kafka/bin/kafka-server-start.sh /app/kraft.properties &
  children+=("$!")
fi
java -XX:+TieredCompilation -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -Xss384k -Xms40m -Xmx110m -XX:MaxDirectMemorySize=24m -jar /app/planner.jar &
children+=("$!")
wait -n
