package app.wishora.config;

import app.wishora.common.api.ApiEnvelope;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Component
public class ApiRateLimitInterceptor implements HandlerInterceptor, WebMvcConfigurer {
    private static final long WINDOW_MILLIS = Duration.ofMinutes(15).toMillis();
    private final Cache<String, RequestWindow> windows = Caffeine.newBuilder()
            .maximumSize(20_000)
            .expireAfterAccess(15, TimeUnit.MINUTES)
            .build();
    private final ObjectMapper objectMapper;

    public ApiRateLimitInterceptor(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/v1/**");
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        String key = request.getRemoteAddr();
        if (!allow(key + ":all", 300) ||
                (request.getRequestURI().startsWith("/api/v1/auth/") && !allow(key + ":auth", 10)) ||
                (request.getMethod().equals("POST") && isOccasionGiftWrite(request.getRequestURI())
                        && !allow(key + ":occasion-gifts", 30)) ||
                (request.getMethod().equals("POST") && isPaymentWrite(request.getRequestURI())
                        && !allow(key + ":dream-payments", 10))) {
            response.setStatus(429);
            response.setHeader("Retry-After", "900");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(response.getOutputStream(),
                    ApiEnvelope.failure("RATE_LIMITED", "Too many requests. Please try again later."));
            return false;
        }
        return true;
    }

    private static boolean isPaymentWrite(String path) {
        return path.contains("/contributions")
                || path.endsWith("/payout-account")
                || path.endsWith("/personal-savings");
    }

    private static boolean isOccasionGiftWrite(String path) {
        return path.contains("/occasions/invite/") && path.contains("/gifts/");
    }

    private boolean allow(String key, int limit) {
        long now = System.currentTimeMillis();
        RequestWindow window = windows.get(key, ignored -> new RequestWindow(now));
        synchronized (window) {
            if (now - window.startedAt >= WINDOW_MILLIS) {
                window.startedAt = now;
                window.count = 0;
            }
            if (window.count >= limit) {
                return false;
            }
            window.count++;
            return true;
        }
    }

    private static final class RequestWindow {
        private long startedAt;
        private int count;

        private RequestWindow(long startedAt) {
            this.startedAt = startedAt;
        }
    }
}
