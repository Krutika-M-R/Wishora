package app.wishora.config;

import com.zaxxer.hikari.HikariDataSource;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DatabaseConfiguration {
    @Bean
    HikariDataSource dataSource(
            @Value("${DATABASE_URL}") String databaseUrl,
            @Value("${DATABASE_USERNAME:}") String configuredUsername,
            @Value("${DATABASE_PASSWORD:}") String configuredPassword
    ) {
        ConnectionSettings settings = connectionSettings(databaseUrl, configuredUsername, configuredPassword);
        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(settings.jdbcUrl());
        if (!settings.username().isBlank()) {
            dataSource.setUsername(settings.username());
        }
        if (!settings.password().isBlank()) {
            dataSource.setPassword(settings.password());
        }
        dataSource.setPoolName("wishora-postgres");
        dataSource.setMaximumPoolSize(10);
        return dataSource;
    }

    static ConnectionSettings connectionSettings(String databaseUrl, String username, String password) {
        if (databaseUrl.startsWith("jdbc:postgresql://")) {
            return new ConnectionSettings(databaseUrl, username, password);
        }
        if (!databaseUrl.startsWith("postgresql://") && !databaseUrl.startsWith("postgres://")) {
            throw new IllegalArgumentException("DATABASE_URL must be a PostgreSQL connection URL");
        }

        try {
            URI uri = URI.create(databaseUrl);
            if (uri.getHost() == null || uri.getRawPath() == null) {
                throw new IllegalArgumentException();
            }
            String jdbcUrl = "jdbc:postgresql://" + uri.getHost()
                    + (uri.getPort() < 0 ? "" : ":" + uri.getPort())
                    + uri.getRawPath()
                    + (uri.getRawQuery() == null ? "" : "?" + uri.getRawQuery());

            String resolvedUsername = username;
            String resolvedPassword = password;
            String userInfo = uri.getRawUserInfo();
            if (userInfo != null) {
                int separator = userInfo.indexOf(':');
                String urlUsername = separator < 0 ? userInfo : userInfo.substring(0, separator);
                String urlPassword = separator < 0 ? "" : userInfo.substring(separator + 1);
                if (resolvedUsername.isBlank()) {
                    resolvedUsername = decode(urlUsername);
                }
                if (resolvedPassword.isBlank()) {
                    resolvedPassword = decode(urlPassword);
                }
            }
            return new ConnectionSettings(jdbcUrl, resolvedUsername, resolvedPassword);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("DATABASE_URL must be a valid PostgreSQL connection URL");
        }
    }

    private static String decode(String value) {
        return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    record ConnectionSettings(String jdbcUrl, String username, String password) {}
}
