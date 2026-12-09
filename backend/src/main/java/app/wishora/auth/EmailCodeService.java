package app.wishora.auth;

import app.wishora.common.exception.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmailCodeService {
    private static final int MAX_ATTEMPTS = 5;
    private static final SecureRandom RANDOM = new SecureRandom();
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final EmailVerificationCodeRepository codeRepository;
    private final PasswordEncoder passwordEncoder;
    private final byte[] hashKey;

    public EmailCodeService(
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            EmailVerificationCodeRepository codeRepository,
            PasswordEncoder passwordEncoder,
            @Value("${JWT_SECRET}") String jwtSecret
    ) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.codeRepository = codeRepository;
        this.passwordEncoder = passwordEncoder;
        this.hashKey = jwtSecret.getBytes(StandardCharsets.UTF_8);
    }

    @Transactional
    public String issueSignupCode(
            String email,
            EmailVerificationCode.SignupDetails signupDetails,
            String rawPassword
    ) {
        User existingUser = userRepository.findByEmail(email).orElse(null);
        if (existingUser != null && existingUser.getPasswordHash() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REGISTERED",
                    "This email already has a Wishora account. Choose Log in instead.");
        }

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        LocalDateTime expiresAt = LocalDateTime.now(ZoneOffset.UTC).plusMinutes(10);
        String codeHash = hashCode(email, code);
        String passwordHash = passwordEncoder.encode(rawPassword);
        EmailVerificationCode savedCode = codeRepository.findByEmail(email)
                .orElseGet(() -> new EmailVerificationCode(
                        email, codeHash, AuthIntent.SIGNUP, expiresAt, signupDetails, passwordHash));
        savedCode.replace(codeHash, AuthIntent.SIGNUP, expiresAt, signupDetails, passwordHash);
        codeRepository.save(savedCode);
        return code;
    }

    @Transactional(noRollbackFor = ApiException.class)
    public User verifyCode(String email, String code, AuthIntent intent) {
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        EmailVerificationCode savedCode = codeRepository.findByEmailForUpdate(email)
                .orElseThrow(this::invalidCode);

        if (savedCode.getIntent() != intent
                || savedCode.getConsumedAt() != null
                || !savedCode.getExpiresAt().isAfter(now)
                || savedCode.getAttemptCount() >= MAX_ATTEMPTS) {
            throw invalidCode();
        }

        if (!matchesCode(email, code, savedCode.getCodeHash())) {
            savedCode.incrementAttempts();
            codeRepository.save(savedCode);
            throw invalidCode();
        }

        savedCode.consume(now);
        codeRepository.save(savedCode);

        User user = userRepository.findByEmail(email).orElse(null);
        if (user != null && user.getStatus() != UserStatus.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_UNAVAILABLE",
                    "This account is currently unavailable.");
        }
        if (intent == AuthIntent.SIGNUP && user != null && user.getPasswordHash() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REGISTERED",
                    "This email already has a Wishora account. Choose Log in instead.");
        }
        if (intent == AuthIntent.LOGIN && user == null) {
            throw invalidCode();
        }
        if (intent == AuthIntent.SIGNUP
                && (savedCode.getSignupDisplayName() == null
                || savedCode.getSignupGender() == null
                || savedCode.getSignupAge() == null
                || savedCode.getSignupPasswordHash() == null)) {
            throw invalidCode();
        }
        if (user == null) {
            user = userRepository.save(new User(email, savedCode.getSignupPasswordHash()));
        } else if (intent == AuthIntent.SIGNUP) {
            user.setPasswordHash(savedCode.getSignupPasswordHash());
            user = userRepository.save(user);
        }
        if (intent == AuthIntent.SIGNUP) {
            User verifiedUser = user;
            UserProfile profile = profileRepository.findByUserId(user.getId())
                    .orElseGet(() -> new UserProfile(
                            verifiedUser.getId(),
                            savedCode.getSignupDisplayName(),
                            savedCode.getSignupGender(),
                            savedCode.getSignupAge()
                    ));
            profile.update(savedCode.getSignupDisplayName(), savedCode.getSignupGender(), savedCode.getSignupAge());
            profileRepository.save(profile);
            savedCode.clearSignupDetails();
            codeRepository.save(savedCode);
        }
        return user;
    }

    private String hashCode(String email, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hashKey, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((email + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to hash email verification code", exception);
        }
    }

    private boolean matchesCode(String email, String code, String savedHash) {
        byte[] provided = HexFormat.of().parseHex(hashCode(email, code));
        byte[] expected = HexFormat.of().parseHex(savedHash);
        return MessageDigest.isEqual(provided, expected);
    }

    private ApiException invalidCode() {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_VERIFICATION_CODE",
                "The verification code is invalid or expired. Request a new code and try again.");
    }
}
