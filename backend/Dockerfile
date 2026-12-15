# Stage 1: Build Spring Boot Fat JAR
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app

COPY pom.xml .
COPY .mvn .mvn
COPY mvnw .
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src src
RUN ./mvnw clean package -DskipTests -B

# Stage 2: Minimal Alpine JRE with glibc/libstdc++ compatibility for ONNX Runtime JNI
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN apk add --no-cache libstdc++ gcompat

COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
