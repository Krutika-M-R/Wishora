package app.wishora.auth;

import app.wishora.common.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);
    private final EmailCodeService emailCodeService;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            EmailCodeService emailCodeService,
            EmailService emailService,
            JwtService jwtService,
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.emailCodeService = emailCodeService;
        this.emailService = emailService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void requestSignupCode(String email, SignupDetails details, String password) {
        String code = emailCodeService.issueSignupCode(email, details.toCodeDetails(), password);
        emailService.sendVerificationCode(email, code);
    }

    public AuthSession verifySignupCode(String email, String code) {
        User user = emailCodeService.verifyCode(email, code, AuthIntent.SIGNUP);
        String username = profileRepository.findByUserId(user.getId())
                .map(UserProfile::getDisplayName)
                .orElseThrow(() -> new IllegalStateException("Verified signup is missing its user profile"));
        boolean notificationSent = sendNotification(() -> emailService.sendWelcomeEmail(email, username));
        return createSession(user, notificationSent);
    }

    public AuthSession login(String email, String password) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || user.getStatus() != UserStatus.ACTIVE
                || user.getPasswordHash() == null
                || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS",
                    "Wrong email or password.");
        }
        return createSession(user, sendNotification(() -> emailService.sendLoginNotice(email)));
    }

    private boolean sendNotification(Runnable notification) {
        try {
            notification.run();
            return true;
        } catch (ApiException exception) {
            logger.error("Successful-login notification could not be sent: {}", exception.getMessage());
            return false;
        }
    }

    private AuthSession createSession(User user, boolean notificationSent) {
        return new AuthSession(jwtService.createAccessToken(user),
                new UserSummary(user.getId(), user.getEmail()), notificationSent);
    }

    public record UserSummary(String id, String email) {}

    public record AuthSession(String accessToken, UserSummary user, boolean notificationSent) {}

    public record SignupDetails(String username, String gender, int age) {
        EmailVerificationCode.SignupDetails toCodeDetails() {
            return new EmailVerificationCode.SignupDetails(username, gender, age);
        }
    }
}
