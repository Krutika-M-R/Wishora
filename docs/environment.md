# Environment variables

Set backend values in `backend/.env` for local development or in the deployment environment. Never commit secrets.

| Variable | Purpose |
|---|---|
| `PORT` | Backend HTTP port; defaults to `4000` |
| `DATABASE_URL` | Neon JDBC URL, such as `jdbc:postgresql://<endpoint>.neon.tech/<database>?sslmode=require`; standard `postgresql://` Neon connection URLs are also supported |
| `DATABASE_USERNAME` | Optional Neon database role when credentials are not embedded in `DATABASE_URL` |
| `DATABASE_PASSWORD` | Optional Neon database password when credentials are not embedded in `DATABASE_URL` |
| `CORS_ORIGINS` | Comma-separated allowed browser origins |
| `JWT_SECRET` | HMAC signing secret with at least 32 bytes; generate a random value |
| `SMTP_HOST` | SMTP server hostname for verification, welcome, and sign-in emails |
| `SMTP_PORT` | SMTP server port, commonly `587` or `465` |
| `SMTP_USER` | SMTP account username |
| `SMTP_PASSWORD` | SMTP account password or provider app password |
| `SMTP_FROM` | Verified sender email address |
| `SMTP_SECURE` | Set to `true` for implicit TLS, commonly with port `465` |
| `EXPO_PUBLIC_API_URL` | Frontend API base URL; set the computer's LAN IP when testing on a physical phone |

Use the JDBC URL with separate username/password variables, or keep the standard `postgresql://` URL from Neon. Configure TLS with `sslmode=require`. The existing backend `.env` connection URL format remains supported. Spring Boot can read the local Java-properties-compatible `.env` file when run from either the repository root or `backend/`.
