# Development setup

Wishora uses separate `frontend/` and `backend/` folders and does not use npm workspaces.

## Prerequisites

- Java 21 and Maven 3.9+
- Node.js 22+ and npm 10+ for the frontend only
- A Neon PostgreSQL project

## Backend

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `DATABASE_URL` to the Neon JDBC endpoint and database name, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, and an independent `JWT_SECRET` with at least 32 bytes.
3. Configure all SMTP values to send signup verification and welcome emails, and optional sign-in alerts. Signup collects username, gender, age, email, and a password of 8–72 characters. Users must be at least 12; verification codes expire after 10 minutes and allow up to five attempts. Login uses email and password.
4. Start from the repository root with `mvn -f backend/pom.xml spring-boot:run` or `npm run dev:api`.
5. Flyway runs pending migrations on startup. To run migrations without starting the API, use `npm run db:migrate`. Do not run Prisma commands; Prisma has been removed.

The API defaults to port `4000`, with browser CORS origins `http://localhost:8081` and `http://localhost:8082`. Override them with `PORT` and `CORS_ORIGINS`.

## Frontend

The existing Expo + React Native + TypeScript application remains separate and unchanged. Install and start it independently:

```powershell
npm install --prefix frontend
Copy-Item frontend/.env.example frontend/.env
npm run dev:web
npm run dev:frontend
```

For a physical phone, set `EXPO_PUBLIC_API_URL` to the development computer's LAN address and port in `frontend/.env`. Android and iOS require an emulator/device setup appropriate to the platform.

After login or signup, the frontend remembers the session across app restarts using Expo SecureStore on iOS/Android and browser local storage on web. Sign out from the Profile screen to remove the saved session. Access tokens expire after seven days, after which you must sign in again.

## Dream contributions

Owners can add or remove a UPI ID in Dreams & Goals settings. Shared dream pages provide a UPI payment link; contributors pay directly from their UPI app and submit the transaction reference/UTR. Contributions stay pending until the owner confirms or rejects them. Owners can record offline contributions and edit pending or confirmed UPI/offline records. Wishora does not process or hold money and does not automatically verify UPI transactions. Personal-savings entries only update progress. No payment gateway credentials or native payment SDK are required.

## Useful commands

```powershell
mvn -f backend/pom.xml clean verify
npm run test
npm run build:api
```

API health is available at `http://localhost:4000/api/v1/health`; Swagger UI is at `http://localhost:4000/docs`.
