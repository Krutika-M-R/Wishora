package app.wishora.dream;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.wishora.auth.JwtService;
import app.wishora.config.SecurityConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;

@WebMvcTest(DreamPaymentController.class)
@Import(SecurityConfiguration.class)
class DreamPaymentControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DreamPaymentService paymentService;

    @MockitoBean
    private JwtService jwtService;

    @Test
    void legacyPaymentOrderEndpointIsNoLongerAvailable() throws Exception {
        mockMvc.perform(post("/api/v1/dreams/shared/share-code/payment-orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"contributorName":"A friend","amount":250,"message":"Enjoy!"}
                                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void legacyPayoutAccountEndpointIsNoLongerAvailable() throws Exception {
        mockMvc.perform(get("/api/v1/dreams/payout-account")
                        .with(SecurityMockMvcRequestPostProcessors.user("owner")))
                .andExpect(status().isNotFound());
    }

    @Test
    void legacyPaymentVerificationEndpointIsNoLongerAvailable() throws Exception {
        mockMvc.perform(post("/api/v1/dreams/payments/verify")
                        .with(SecurityMockMvcRequestPostProcessors.user("owner"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"razorpayOrderId":"order-1","razorpayPaymentId":"pay-1","razorpaySignature":"signature"}
                                """))
                .andExpect(status().isNotFound());
    }
}
