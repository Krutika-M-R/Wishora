package app.wishora.occasion;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import app.wishora.occasion.OccasionEnums.JoinPermission;
import app.wishora.occasion.OccasionEnums.Visibility;
import app.wishora.occasion.OccasionRequests.CreateRequest;
import app.wishora.occasion.OccasionResponses.OccasionDetail;
import app.wishora.occasion.OccasionResponses.OccasionGiftItem;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(OccasionController.class)
@Import(SecurityConfiguration.class)
class OccasionControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OccasionService occasionService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void occasionListRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/occasions"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void inviteLookupIsPublic() throws Exception {
        mockMvc.perform(get("/api/v1/occasions/invite/abc123"))
                .andExpect(status().isOk());
    }

    @Test
    void guestCanAddCustomGiftWithoutAuthentication() throws Exception {
        when(occasionService.addGuestGift(eq("abc123"), any()))
                .thenReturn(new OccasionGiftItem(
                        "gift-1", "Baby blanket", "GUEST", true, "Alex", "For the little one.", null, null));

        mockMvc.perform(post("/api/v1/occasions/invite/abc123/gifts/custom")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Baby blanket",
                                  "contributorName":"Alex",
                                  "message":"For the little one."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("Baby blanket"))
                .andExpect(jsonPath("$.data.contributorName").value("Alex"))
                .andExpect(jsonPath("$.data.claimed").value(true));
    }

    @Test
    void addingGiftIdeaRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/api/v1/occasions/occasion-1/gifts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Baby blanket"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createAcceptsDataUriBanner() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("owner-1");
        when(occasionService.create(eq("owner-1"), any(CreateRequest.class)))
                .thenReturn(new OccasionDetail(
                        "occasion-1", "Birthday", "My Birthday", LocalDate.of(2099, 12, 20),
                        "18:30", null, false, null, "data:image/jpeg;base64,",
                        JoinPermission.INVITE_AND_CONNECTIONS, false, Visibility.PUBLIC,
                        "invite-1", "wishora://invite/invite-1", List.of(), List.of(), null, null, List.of()));

        String requestBody = """
                {
                  "occasionType":"Birthday",
                  "title":"My Birthday",
                  "occasionDate":"2099-12-20",
                  "occasionTime":"18:30",
                  "onlineEvent":false,
                  "bannerUrl":"%s",
                  "joinPermission":"INVITE_AND_CONNECTIONS",
                  "approvalRequired":false,
                  "visibility":"PUBLIC",
                  "giftCategories":[],
                  "wishlistIds":[]
                }
                """.formatted("data:image/jpeg;base64," + "A".repeat(3000));

        mockMvc.perform(post("/api/v1/occasions")
                        .header("Authorization", "Bearer test-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value("occasion-1"));
    }
}
