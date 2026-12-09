package app.wishora.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.ProfileRequests.UpdateProfileRequest;
import app.wishora.config.SecurityConfiguration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ProfileController.class)
@Import(SecurityConfiguration.class)
class ProfileControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProfileService profileService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void profileRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/profile"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void upiIdFetchRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/profile/upi-id"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void updateValidatesAndReturnsSavedProfile() throws Exception {
        LocalDate dateOfBirth = LocalDate.now(ZoneOffset.UTC).minusYears(30);
        when(jwtService.getSubject("test-token")).thenReturn("owner-1");
        when(profileService.update(any(), any(UpdateProfileRequest.class))).thenReturn(new ProfileResponse(
                "owner-1", "Taylor", "person@example.com", dateOfBirth, "Woman",
                "Toronto", "Gift enthusiast", "data:image/jpeg;base64,aGVsbG8="
        ));

        mockMvc.perform(put("/api/v1/profile")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username":"Taylor",
                                  "email":"changed@example.com",
                                  "dateOfBirth":"%s",
                                  "gender":"Woman",
                                  "location":"Toronto",
                                  "bio":"Gift enthusiast",
                                  "avatarUrl":"data:image/jpeg;base64,aGVsbG8="
                                }
                                """.formatted(dateOfBirth)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("Taylor"))
                .andExpect(jsonPath("$.data.profileId").value("owner-1"))
                .andExpect(jsonPath("$.data.email").value("person@example.com"))
                .andExpect(jsonPath("$.data.location").value("Toronto"))
                .andExpect(jsonPath("$.data.avatarUrl").value("data:image/jpeg;base64,aGVsbG8="));
    }

    @Test
    void upiIdCanBeSavedAndInvalidIdsAreRejected() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("owner-1");
        when(profileService.updateUpiId(any(), any())).thenReturn(new UpiIdResponse("name@bank"));
        when(profileService.updateUpiId(any(), isNull())).thenReturn(new UpiIdResponse(null));
        when(profileService.getUpiId("owner-1")).thenReturn(new UpiIdResponse("name@bank"));

        mockMvc.perform(get("/api/v1/profile/upi-id")
                        .header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.upiId").value("name@bank"));

        mockMvc.perform(put("/api/v1/profile/upi-id")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"upiId\":\"name@bank\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.upiId").value("name@bank"));

        mockMvc.perform(put("/api/v1/profile/upi-id")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"upiId\":\"not-a-upi-id\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/v1/profile/upi-id")
                        .header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.upiId").doesNotExist());
    }

    @Test
    void publicProfileLinkCanBeOpenedWithoutAuthentication() throws Exception {
        LocalDate dateOfBirth = LocalDate.now(ZoneOffset.UTC).minusYears(30);
        when(profileService.getPublic("owner-1")).thenReturn(new ProfileResponse(
                "owner-1", "Taylor", "person@example.com", dateOfBirth, "Woman",
                "Toronto", "Gift enthusiast", "data:image/jpeg;base64,aGVsbG8="
        ));

        mockMvc.perform(get("/api/v1/profile/public/owner-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.profileId").value("owner-1"))
                .andExpect(jsonPath("$.data.email").value("person@example.com"))
                .andExpect(jsonPath("$.data.dateOfBirth").value(dateOfBirth.toString()));
    }
}
