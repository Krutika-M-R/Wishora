package app.wishora.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class DatabaseConfigurationTest {
    @Test
    void convertsNeonConnectionUrisWithoutLoggingOrLosingCredentials() {
        DatabaseConfiguration.ConnectionSettings settings = DatabaseConfiguration.connectionSettings(
                "postgresql://neon_user:p%40ss+word@ep-example.neon.tech:5432/neondb?sslmode=require",
                "",
                ""
        );

        assertEquals("jdbc:postgresql://ep-example.neon.tech:5432/neondb?sslmode=require", settings.jdbcUrl());
        assertEquals("neon_user", settings.username());
        assertEquals("p@ss+word", settings.password());
    }

    @Test
    void jdbcUrlsUseSeparateCredentialsWhenProvided() {
        DatabaseConfiguration.ConnectionSettings settings = DatabaseConfiguration.connectionSettings(
                "jdbc:postgresql://ep-example.neon.tech/neondb?sslmode=require",
                "neon_user",
                "neon_password"
        );

        assertEquals("jdbc:postgresql://ep-example.neon.tech/neondb?sslmode=require", settings.jdbcUrl());
        assertEquals("neon_user", settings.username());
        assertEquals("neon_password", settings.password());
    }
}
