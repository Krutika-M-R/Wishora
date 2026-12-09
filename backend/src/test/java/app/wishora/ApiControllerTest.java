package app.wishora;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.AuthController;
import app.wishora.auth.AuthIntent;
import app.wishora.auth.AuthService;
import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import app.wishora.health.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.context.annotation.Import;

@WebMvcTest({HealthController.class, AuthController.class})
@Import(SecurityConfiguration.class)
class ApiControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void healthReturnsThePublicApiEnvelope() throws Exception {
        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("ok"))
                .andExpect(jsonPath("$.data.service").value("wishora-api"))
                .andExpect(jsonPath("$.data.databaseUrl").doesNotExist());
    }

    @Test
    void requestCodeValidatesAndNormalizesSignupDetails() throws Exception {
        mockMvc.perform(post("/api/v1/auth/request-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":" Person@Example.com ","intent":"signup","username":"Taylor","gender":"Woman","age":24,"password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.message")
                        .value("A verification code has been sent to your email address."));
        verify(authService).requestSignupCode(
                "person@example.com", new AuthService.SignupDetails("Taylor", "Woman", 24), "password123");
    }

    @Test
    void verifyCodeRejectsMalformedCodesBeforeCallingTheService() throws Exception {
        mockMvc.perform(post("/api/v1/auth/verify-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"person@example.com","code":"123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"));
    }

    @Test
    void verifyCodeReturnsTheCurrentSessionResponseShape() throws Exception {
        when(authService.verifySignupCode("person@example.com", "123456"))
                .thenReturn(new AuthService.AuthSession("test-token",
                        new AuthService.UserSummary("user-1", "person@example.com"), true));

        mockMvc.perform(post("/api/v1/auth/verify-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"person@example.com","code":"123456"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("test-token"))
                .andExpect(jsonPath("$.data.user.email").value("person@example.com"))
                .andExpect(jsonPath("$.data.notificationSent").value(true));
        verify(authService).verifySignupCode("person@example.com", "123456");
    }

    @Test
    void loginUsesEmailAndPassword() throws Exception {
        when(authService.login("person@example.com", "password123"))
                .thenReturn(new AuthService.AuthSession("test-token",
                        new AuthService.UserSummary("user-1", "person@example.com"), true));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":" Person@Example.com ","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("test-token"))
                .andExpect(jsonPath("$.data.user.email").value("person@example.com"));
        verify(authService).login("person@example.com", "password123");
    }
}
