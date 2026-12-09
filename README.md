# Wishora

Wishora is split into independent applications; it does not use npm workspaces.

- `frontend/`: React Native + Expo + TypeScript application for Android, iOS, and web.
- `backend/`: Java 21, Spring Boot, REST API, Spring Data JPA, Hibernate, and Flyway.
- `docs/`: Development, architecture, environment, and testing documentation.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 22+ and npm 10+ (frontend only)
- A Neon PostgreSQL database

## Configure the backend

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

In `backend/.env`, set the Neon JDBC URL, database username/password, and a random `JWT_SECRET` of at least 32 bytes. Keep this file private and out of version control. The JDBC URL uses the Neon endpoint and database name, for example:

```text
DATABASE_URL=jdbc:postgresql://<endpoint>.neon.tech/<database>?sslmode=require
```

Set SMTP values to send signup verification and welcome emails. Signup asks for username, gender, age (12+), email, and a password (8–72 characters); login uses email and password. The frontend environment file can remain unchanged; for a physical device, set `EXPO_PUBLIC_API_URL` to the computer's LAN address and API port.

## Deploy to Render

The root `render.yaml` Blueprint deploys the Spring Boot API on Render's free web-service plan and the Expo web export as a free static site. It uses the existing Neon PostgreSQL database; the backend runs Flyway migrations on startup. The free API service can sleep while idle and may take about a minute to wake; Render requests on the service count toward workspace quotas. Free Render services cannot send SMTP traffic on ports 25, 465, or 587, so production signup email verification needs an email provider/API that works over HTTPS or a paid service. The frontend install command uses npm's legacy peer resolution because Expo Router 58 declares an optional React Native Testing Library 14+ peer while the existing test dependency is pinned to 13; the locked dependency versions are otherwise preserved.

1. Push this project to a GitHub repository. Do not commit `.env` files.
2. In Render, choose **New → Blueprint**, connect the repository, and select the root `render.yaml`.
3. Enter the Neon connection values when prompted:
   - `DATABASE_URL`: `jdbc:postgresql://<your-neon-host>/<your-database>?sslmode=require`
   - `DATABASE_USERNAME` and `DATABASE_PASSWORD`: the Neon role credentials.
4. After the two services are created, set the web service's `EXPO_PUBLIC_API_URL` to `https://<your-api-service>.onrender.com`.
5. Set the API service's `CORS_ORIGINS` to the exact web origin, for example `https://<your-web-service>.onrender.com` (no trailing slash). If you later add a custom domain, update this value too.
6. For email verification and signup to work in production, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, and `SMTP_SECURE` on the API service. Redeploy after changing environment variables.

The Blueprint generates `JWT_SECRET` automatically. Keep database credentials and all SMTP values in Render's environment settings, not in source control. The frontend `.npmrc` enables legacy peer resolution so Render's default `npm install` command works with the current Expo Router and React Native Testing Library versions; the Blueprint build command also passes this option explicitly. The Expo API URL is embedded at web build time, so redeploy the static site after changing it. Check the API at `/api/v1/health` after deployment.

## Run and test

```powershell
mvn -f backend/pom.xml spring-boot:run
```

The backend listens on port `4000` by default. Flyway applies migrations during startup. The API can also be started from the project root with `npm run dev:api`. To build and test:

```powershell
mvn -f backend/pom.xml clean verify
npm run test
```

To apply pending migrations without starting the web server, run `npm run db:migrate`. Set `PORT` to override the backend port.

Run the frontend separately:

```powershell
npm install --prefix frontend
npm run dev:web
npm run dev:frontend
npm run android
npm run ios
```

- API health: `http://localhost:4000/api/v1/health`
- Swagger UI: `http://localhost:4000/docs`

See [docs/development.md](./docs/development.md) for the full setup and run instructions.

## Wishlist management

Phase 2 provides authenticated wishlist and item management. Use the Wishlists tab to create multiple private or public lists, add/edit/remove items, and track purchased status. Public wishlists can be read at `GET /api/v1/wishlists/public/{wishlistId}`; every management endpoint is scoped to the signed-in owner.

The API supports `GET`/`POST /api/v1/wishlists`, `GET`/`PUT`/`DELETE /api/v1/wishlists/{wishlistId}`, and `POST`/`PUT`/`DELETE /api/v1/wishlists/{wishlistId}/items[/{itemId}]`. Flyway migration `V3` creates the wishlist tables and cascades item deletion when a wishlist is removed.

## Gift discovery

The authenticated Gift Discovery screen searches Amazon, Myntra, Flipkart, and Meesho by opening each retailer's own search page. The API endpoint `GET /api/v1/gifts/search` accepts optional `q`, `category`, and `store` parameters and returns store search links plus category and popular-search suggestions. Saved product links are managed through `GET`/`POST /api/v1/gifts/favorites` and `DELETE /api/v1/gifts/favorites/{giftId}`; each user's saved links are private and scoped to their account.

No authorized live product feeds or store API credentials are configured, so Wishora does not display fabricated products, prices, images, or inventory. Store and price filtering must currently be done on the retailer's website. Configure permitted retailer APIs or affiliate feeds before enabling live product listings or Wishora-side price filters. Flyway migration `V5` creates the saved-gift table.

## Profile

The authenticated profile API reads and updates the current user's profile at `GET` and `PUT /api/v1/profile`. Profile edits include username, date of birth, gender, place, bio, and a JPEG/PNG profile image; the account email is returned read-only from the user's sign-in account. Flyway migration `V6` adds date of birth, place, and bio fields.

The profile card can generate an app deep link and copy/share it. `GET /api/v1/profile/public/{profileId}` serves the shared profile without authentication; it includes the profile email and date of birth as well as other card details. Anyone who receives the link can see that information, so share it only with people you trust.

## Dreams and goals

Authenticated dream management uses `GET`/`POST /api/v1/dreams`, `GET`/`PUT`/`DELETE /api/v1/dreams/{dreamId}`. Dreams can have an optional target date and owner-controlled share-link visibility, supporter-name, contribution-amount, anonymous-contribution, and message settings. Private dreams return `404` to anyone except their owner, even when the share code is known. Public shared details include confirmed contributions only; pending and rejected entries and transaction references are visible only to the owner. Owners can set or remove their UPI ID at `GET`/`PUT`/`DELETE /api/v1/profile/upi-id`; it is shown on public shared dream pages. Contributors pay the owner directly with their UPI app and submit a transaction reference at `POST /api/v1/dreams/shared/{shareCode}/contributions`; the record remains pending until the owner confirms or rejects it. Only confirmed contributions and personal-savings entries affect progress. Anonymous choices and all dream privacy settings are enforced by the API, not only hidden in the UI. Owners can record offline contributions and edit pending or confirmed UPI/offline records at `/api/v1/dreams/{dreamId}/contributions`. Personal savings at `POST /api/v1/dreams/{dreamId}/personal-savings` update progress without moving money. Shared dream pages include recent confirmed activity and a contribution-history view. Persisted 25%, 50%, 75%, and 100% milestones are recorded once, with owner-side acknowledgement preventing repeated celebrations. Flyway migrations `V7`–`V10` add dreams, manual contribution tracking, owner UPI IDs, and contributor-profile links; `V11` adds target dates, privacy preferences, anonymous contributions, and milestone records.

Wishora does not process or hold payments. UPI transfers happen directly between the contributor and dream owner; contribution records are manually reviewed and are not automatically verified by Wishora. The previous gateway's payment endpoints are disabled; historical payment data and backend classes are retained.
