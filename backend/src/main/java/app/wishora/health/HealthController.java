package app.wishora.health;

import app.wishora.common.api.ApiEnvelope;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {
    private final String version;

    public HealthController(@Value("${app.version:0.1.0}") String version) {
        this.version = version;
    }

    @GetMapping
    public ApiEnvelope<HealthData> health() {
        return ApiEnvelope.success(new HealthData("ok", "wishora-api", version, Instant.now()));
    }

    public record HealthData(String status, String service, String version, Instant timestamp) {}
}
