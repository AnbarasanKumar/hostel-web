# Stage 1: Build
FROM eclipse-temurin:17-jdk AS builder

WORKDIR /app

# Copy Maven wrapper and pom first for dependency caching
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Make mvnw executable and download dependencies
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Copy source and build
COPY src src
RUN ./mvnw package -DskipTests -B

# Stage 2: Runtime
FROM eclipse-temurin:17-jre

WORKDIR /app

# Copy the built jar
COPY --from=builder /app/target/hostel-0.0.1-SNAPSHOT.jar app.jar

# Expose application port
EXPOSE 8080

# Environment variables (override at runtime on EC2)
ENV SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/anbarasasnkumar_hostel_management?createDatabaseIfNotExist=true&serverTimezone=Asia/Kolkata
ENV SPRING_DATASOURCE_USERNAME=root
ENV SPRING_DATASOURCE_PASSWORD=root
ENV JWT_SECRET=Q3VqU1h0T0FJd1h3cWJzWjFZQk9yR0tOb1l3V1p3b1R3dE5Xb2RkYz0=

ENTRYPOINT ["java", "-jar", "app.jar"]