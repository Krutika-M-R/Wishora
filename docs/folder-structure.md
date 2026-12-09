# Folder structure

```text
Wishora/
  frontend/                  Expo Router and React Native TypeScript app
  backend/
    src/main/java/app/wishora/
      auth/                   Email-code authentication and persistence
      common/                 API envelopes and exception handling
      config/                 Security, mail, rate limits, and CORS
      health/                 Health endpoint
    src/main/resources/
      db/migration/            Flyway SQL migrations
    src/test/java/             Backend API tests
  docs/                        Project documentation
  infrastructure/              Deployment and infrastructure configuration
```

The frontend and backend are independent and are not organized as npm workspaces.
