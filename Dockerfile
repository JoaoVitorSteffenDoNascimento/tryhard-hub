# Build Stage 1: Frontend React (Vite)
FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

# Build Stage 2: Backend Java 21 + Spring Boot (incorporando frontend dist/ em static/)
FROM eclipse-temurin:21-jdk-alpine AS backend-build
WORKDIR /app/backend
COPY backend/gradlew ./
COPY backend/gradle ./gradle
COPY backend/settings.gradle backend/build.gradle ./
RUN chmod +x gradlew && ./gradlew dependencies --no-daemon || true
COPY backend/src ./src
COPY --from=frontend-build /app/dist ./src/main/resources/static
RUN ./gradlew bootJar -x test --no-daemon

# Runtime Stage 3: JRE 21 enxuto para produção no Render
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=backend-build /app/backend/build/libs/*.jar /app/app.jar
RUN chown -R appuser:appgroup /app
USER appuser
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -Dspring.profiles.active=prod -DTRYHARD_EMBEDDED_PG=false -jar /app/app.jar"]
