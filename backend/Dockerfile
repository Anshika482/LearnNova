# Multi-stage Dockerfile for Learnova Spring Boot Backend
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B clean package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S learnova && adduser -S learnova -G learnova
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /app/uploads && chown -R learnova:learnova /app
USER learnova
ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:${PORT:-${SERVER_PORT:-8080}}/actuator/health || exit 1
ENTRYPOINT ["java", "-Xmx320m", "-XX:+UseSerialGC", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
