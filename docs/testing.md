# Testing

Run the frontend and backend tests from the project root:

```powershell
npm run test
```
Run the backend tests and validation independently:

```powershell
mvn -f backend/pom.xml test
mvn -f backend/pom.xml clean verify
```
The Spring MVC and service tests verify health, signup validation and email normalization, verification-code handling, password-based login, incorrect credentials, session response shapes, manual dream contribution validation and status behavior, UPI ID validation, and that legacy gateway endpoints are no longer available. These tests do not require a Neon database or SMTP. Hibernate schema validation and Flyway migration execution require a configured PostgreSQL database, and email delivery requires SMTP configuration.

The frontend test command remains the Expo/Jest runner; `npm --prefix frontend run lint` performs its TypeScript check.
