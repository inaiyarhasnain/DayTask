# Stage 1: Build TypeScript + React frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Stage 2: Build Java Spring Boot backend with bundled frontend static assets
FROM maven:3.9-eclipse-temurin-17-alpine AS backend-builder
WORKDIR /app/backend

COPY backend/pom.xml ./
RUN mvn dependency:go-offline -B

COPY backend/src ./src
COPY --from=frontend-builder /app/frontend/dist ./src/main/resources/static

RUN mvn clean package -DskipTests -B

# Stage 3: Minimal production runtime
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

RUN mkdir -p /app/data
COPY --from=backend-builder /app/backend/target/daytask-backend-1.0.0.jar app.jar

ENV PORT=8080
ENV SPRING_DATASOURCE_URL=jdbc:h2:file:/app/data/tasksdb;AUTO_SERVER=TRUE

EXPOSE 8080
VOLUME ["/app/data"]

ENTRYPOINT ["java", "-jar", "app.jar"]
