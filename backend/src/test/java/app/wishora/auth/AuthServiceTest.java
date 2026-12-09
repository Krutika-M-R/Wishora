package app.wishora.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.common.exception.ApiException;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailVerificationCodeRepository codeRepository;

    @Mock
    private UserProfileRepository profileRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private JwtService jwtService;

    @Mock
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    private AuthService authService;
    private EmailVerificationCode savedCode;
    private UserProfile savedProfile;

    @BeforeEach
    void setUp() {
        EmailCodeService codeService = new EmailCodeService(
                userRepository, profileRepository, codeRepository, passwordEncoder, "test-secret-".repeat(3));
        authService = new AuthService(
                codeService, emailService, jwtService, userRepository, profileRepository, passwordEncoder);
    }

    private void stubPersistence() {
        when(codeRepository.findByEmail(anyString())).thenAnswer(invocation ->
                Optional.ofNullable(savedCode));
        when(codeRepository.findByEmailForUpdate(anyString())).thenAnswer(invocation ->
                Optional.ofNullable(savedCode));
        when(codeRepository.save(any(EmailVerificationCode.class))).thenAnswer(invocation -> {
            savedCode = invocation.getArgument(0);
            savedCode.beforeInsert();
            return savedCode;
        });
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.beforeInsert();
            return user;
        });
        when(profileRepository.save(any(UserProfile.class))).thenAnswer(invocation -> {
            savedProfile = invocation.getArgument(0);
            return savedProfile;
        });
        when(profileRepository.findByUserId(anyString())).thenAnswer(invocation ->
                savedProfile != null && savedProfile.getUserId().equals(invocation.getArgument(0))
                        ? Optional.of(savedProfile)
                        : Optional.empty());
        when(passwordEncoder.encode("password123")).thenReturn("bcrypt-password-hash");
    }

    @Test
    void signupCodesAreHashedAndCannotBeReused() {
        stubPersistence();
        String email = "person@example.com";
        authService.requestSignupCode(
                email, new AuthService.SignupDetails("Taylor", "Prefer not to say", 24), "password123");

        ArgumentCaptor<String> deliveredCode = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationCode(eq(email), deliveredCode.capture());
        assertNotEquals(deliveredCode.getValue(), savedCode.getCodeHash());
        when(jwtService.createAccessToken(any(User.class))).thenReturn("signed-token");

        String delivered = deliveredCode.getValue();
        String wrongCode = (char) ('0' + (delivered.charAt(0) - '0' + 1) % 10) + delivered.substring(1);
        assertThrows(ApiException.class, () -> authService.verifySignupCode(email, wrongCode));
        assertEquals(1, savedCode.getAttemptCount());

        AuthService.AuthSession session = authService.verifySignupCode(email, deliveredCode.getValue());
        assertEquals("signed-token", session.accessToken());
        assertEquals(email, session.user().email());
        assertNotNull(session.user().id());
        assertTrue(session.notificationSent());
        assertNotNull(savedCode.getConsumedAt());
        assertThrows(ApiException.class,
                () -> authService.verifySignupCode(email, deliveredCode.getValue()));
        verify(emailService).sendWelcomeEmail(email, "Taylor");
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("bcrypt-password-hash", userCaptor.getValue().getPasswordHash());
        verify(profileRepository).save(any(UserProfile.class));
        assertEquals(userCaptor.getValue().getId(), savedProfile.getUserId());
        assertEquals("Taylor", savedProfile.getDisplayName());
        assertEquals(null, savedCode.getSignupPasswordHash());
    }

    @Test
    void verifiedSignupUpgradesAnExistingEmailOnlyAccount() {
        stubPersistence();
        User legacyUser = new User("legacy@example.com");
        legacyUser.beforeInsert();
        when(userRepository.findByEmail(legacyUser.getEmail())).thenReturn(Optional.of(legacyUser));
        when(jwtService.createAccessToken(legacyUser)).thenReturn("upgraded-token");

        authService.requestSignupCode(
                legacyUser.getEmail(),
                new AuthService.SignupDetails("Legacy User", "Man", 31),
                "password123"
        );
        ArgumentCaptor<String> deliveredCode = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendVerificationCode(eq(legacyUser.getEmail()), deliveredCode.capture());

        AuthService.AuthSession session = authService.verifySignupCode(
                legacyUser.getEmail(), deliveredCode.getValue());

        assertEquals("upgraded-token", session.accessToken());
        assertEquals("bcrypt-password-hash", legacyUser.getPasswordHash());
        assertEquals("Legacy User", savedProfile.getDisplayName());
        verify(userRepository).save(legacyUser);
    }

    @Test
    void loginRequiresTheMatchingPasswordAndSendsASignInNotification() {
        User user = new User("person@example.com", "bcrypt-password-hash");
        user.beforeInsert();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", user.getPasswordHash())).thenReturn(true);
        when(jwtService.createAccessToken(user)).thenReturn("signed-token");

        AuthService.AuthSession session = authService.login(user.getEmail(), "password123");

        assertEquals("signed-token", session.accessToken());
        assertTrue(session.notificationSent());
        verify(emailService).sendLoginNotice(user.getEmail());
    }

    @Test
    void incorrectLoginCredentialsUseTheSameError() {
        User user = new User("person@example.com", "bcrypt-password-hash");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-pass", user.getPasswordHash())).thenReturn(false);

        ApiException error = assertThrows(ApiException.class,
                () -> authService.login(user.getEmail(), "wrong-pass"));

        assertEquals("Wrong email or password.", error.getMessage());
        verify(emailService, never()).sendLoginNotice(anyString());
    }
}
