FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
RUN useradd --system --uid 10001 --create-home wishora
COPY --from=build /workspace/target/wishora-api-0.1.0.jar app.jar
USER 10001
EXPOSE 4000
ENTRYPOINT ["java", "-jar", "app.jar"]
