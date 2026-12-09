package app.wishora.dream;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import app.wishora.dream.DreamRequests.DreamRequest;
import app.wishora.dream.DreamRequests.ManualContributionRequest;
import app.wishora.dream.DreamResponses.DreamDetail;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DreamController.class)
@Import(SecurityConfiguration.class)
class DreamControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DreamService dreamService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void ownedDreamsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/dreams"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    void sharedDreamCanBeViewedWithoutAuthentication() throws Exception {
        when(dreamService.getShared(eq("share-code"), nullable(String.class))).thenReturn(dreamDetail());

        mockMvc.perform(get("/api/v1/dreams/shared/share-code"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("A trip"))
                .andExpect(jsonPath("$.data.targetBudget").value(1000.0))
                .andExpect(jsonPath("$.data.collectedAmount").value(250.0));
    }

    @Test
    void manualContributionCanBeSubmittedWithoutAuthentication() throws Exception {
        when(dreamService.addManualContribution(
                eq("share-code"), nullable(String.class), any(ManualContributionRequest.class)))
                .thenReturn(dreamDetail());

        mockMvc.perform(post("/api/v1/dreams/shared/share-code/contributions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "contributorName":"Taylor",
                                  "amount":25,
                                  "message":"You can do it",
                                  "transactionReference":"UPI123456"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("A trip"));
    }

    @Test
    void createValidatesDreamFields() throws Exception {
        when(dreamService.create(eq("owner-1"), any(DreamRequest.class))).thenReturn(dreamDetail());

        mockMvc.perform(post("/api/v1/dreams")
                        .with(SecurityMockMvcRequestPostProcessors.authentication(
                                new UsernamePasswordAuthenticationToken("owner-1", null, List.of())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"A trip","description":"See the mountains","targetBudget":1000}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("A trip"))
                .andExpect(jsonPath("$.data.shareCode").value("share-code"));
    }

    private static DreamDetail dreamDetail() {
        return new DreamDetail(
                "dream-1", "A trip", "See the mountains", null,
                new BigDecimal("1000.00"), null, new BigDecimal("250.00"), new BigDecimal("250.00"),
                BigDecimal.ZERO, new BigDecimal("25.00"), false, null, false,
                true, true, true, true, true, "share-code", null, List.of(), List.of());
    }
}
