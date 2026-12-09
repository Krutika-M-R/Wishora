package app.wishora.auth;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.common.exception.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/request-code")
    public ResponseEntity<ApiEnvelope<RequestCodeResponse>> requestCode(
            @Valid @RequestBody RequestCodeRequest request
    ) {
        authService.requestSignupCode(
                request.email(),
                new AuthService.SignupDetails(request.username(), request.gender(), request.age()),
                request.password()
        );
        return ResponseEntity.ok(ApiEnvelope.success(new RequestCodeResponse(
                "A verification code has been sent to your email address."
        )));
    }

    @PostMapping("/verify-code")
    public ResponseEntity<ApiEnvelope<AuthService.AuthSession>> verifyCode(
            @Valid @RequestBody VerifyCodeRequest request
    ) {
        AuthService.AuthSession session = authService.verifySignupCode(request.email(), request.code());
        return ResponseEntity.ok(ApiEnvelope.success(session));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiEnvelope<AuthService.AuthSession>> login(@Valid @RequestBody LoginRequest request) {
        AuthService.AuthSession session = authService.login(request.email(), request.password());
        return ResponseEntity.ok(ApiEnvelope.success(session));
    }

    public record RequestCodeRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = "signup") String intent,
            @NotBlank @Size(min = 1, max = 80) String username,
            @NotBlank @Size(max = 100)
                    @Pattern(regexp = "(?i)woman|man|non-binary|prefer not to say|self-describe: .+")
                    String gender,
            @Min(12) @Max(120) int age,
            @NotBlank @Size(min = 8, max = 72) String password
    ) {
        public RequestCodeRequest {
            email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
            username = username == null ? null : username.trim();
            gender = gender == null ? null : gender.trim();
            intent = intent == null ? null : intent.trim().toLowerCase(Locale.ROOT);
            password = normalizePassword(password);
        }
    }

    public record VerifyCodeRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Code must contain six digits") String code
    ) {
        public VerifyCodeRequest {
            email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        }
    }

    public record LoginRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password
    ) {
        public LoginRequest {
            email = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
            password = normalizePassword(password);
        }
    }

    public record RequestCodeResponse(String message) {}

    private static String normalizePassword(String password) {
        if (password != null && password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Password must be 72 bytes or fewer.");
        }
        return password;
    }
}
