package app.wishora.gift;

import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import java.util.List;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(GiftController.class)
@Import(SecurityConfiguration.class)
class GiftControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private GiftService giftService;

    @MockitoBean
    private GiftRecordService giftRecordService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void giftSearchRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/gifts/search"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
    }

    @Test
    @WithMockUser
    void searchReturnsExternalSearchLinksAndCategories() throws Exception {
        when(giftService.search("birthday", "", null)).thenReturn(new GiftSearchResponse(
                "birthday",
                "",
                List.of("Birthday", "Fashion"),
                List.of("books"),
                false,
                "Live listings are unavailable.",
                List.of(new GiftSearchResponse.StoreSearch(
                        GiftStore.AMAZON,
                        "Amazon",
                        "https://www.amazon.in/s?k=birthday",
                        false,
                        "Search Amazon directly."
                ))
        ));

        mockMvc.perform(get("/api/v1/gifts/search")
                        .param("q", "birthday")
                        .header("Authorization", "******"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.catalogAvailable").value(false))
                .andExpect(jsonPath("$.data.stores[0].store").value("AMAZON"))
                .andExpect(jsonPath("$.data.stores[0].searchUrl").value("https://www.amazon.in/s?k=birthday"));
    }

    @Test
    void receivedRecordsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/gifts/records/received"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void senderCanCreateGiftRecordForAnotherWishoraMember() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("sender-1");
        when(giftRecordService.create(eq("sender-1"), any())).thenReturn(sampleGift());

        mockMvc.perform(post("/api/v1/gifts/records")
                        .header("Authorization", "Bearer test-token")
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "recipientEmail":"receiver@example.com",
                                  "giftName":"A book",
                                  "occasion":"Birthday",
                                  "giftDate":"2026-12-25",
                                  "message":"Hope you enjoy it."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.giftName").value("A book"))
                .andExpect(jsonPath("$.data.status").value("PLANNED"));
    }

    @Test
    void senderCanUpdateGiftStatus() throws Exception {
        when(jwtService.getSubject("test-token")).thenReturn("sender-1");
        when(giftRecordService.updateStatus(eq("sender-1"), eq("gift-1"), any()))
                .thenReturn(sampleGift());

        mockMvc.perform(patch("/api/v1/gifts/records/gift-1/status")
                        .header("Authorization", "Bearer test-token")
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PURCHASED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("gift-1"));
    }

    private static GiftRecordService.GiftRecordResponse sampleGift() {
        return new GiftRecordService.GiftRecordResponse(
                "gift-1", "A book", null, "Sender", null, "Recipient", null,
                "Birthday", LocalDate.of(2026, 12, 25), "Hope you enjoy it.",
                GiftRecordStatus.PLANNED, false, null, null);
    }
}
