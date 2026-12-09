# Architecture

Wishora contains two independent applications and does not use npm workspaces:

- `frontend/`: React Native + Expo Router application written in TypeScript for Android, iOS, and web.
- `backend/`: Java 21 Spring Boot REST API. Feature controllers and services use Spring Data JPA repositories backed by Hibernate; Flyway manages PostgreSQL migrations.

The API keeps the `/api/v1` prefix and health route. Signup collects username, gender, age, email, and password, verifies the email code, stores a BCrypt password hash and profile, and sends a welcome email. Login checks the email and password and returns a JWT session. Passwords are never stored in plaintext; pending signup data, including the password hash, is removed after verification. Existing email-verified accounts without a password can complete signup once to set their password and profile. The API uses a shared response envelope, request validation, centralized exception handling, CORS, request limits, stateless Spring Security, and JWT validation.

Neon PostgreSQL is configured with environment variables. The initial Flyway migration is designed to adopt the existing Prisma-created tables in place, retain user/profile/session/code data, and convert the old PostgreSQL enum columns to Hibernate-compatible strings. Flyway baselines an existing schema at version 0 so this idempotent initial migration runs against existing Phase 1 tables.

Springdoc serves the API reference at `/docs`. Signup age is validated from 12 to 120; passwords must be 8–72 characters. Gender options include self-description. No Phase 2 API features are included.
