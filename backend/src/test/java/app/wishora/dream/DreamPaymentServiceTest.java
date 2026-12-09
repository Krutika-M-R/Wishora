package app.wishora.dream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.auth.UserProfileRepository;
import app.wishora.common.exception.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class DreamPaymentServiceTest {
    @Mock
    private DreamRepository dreamRepository;

    @Mock
    private DreamContributionRepository contributionRepository;

    @Mock
    private DreamPayoutAccountRepository payoutAccountRepository;

    @Mock
    private UserProfileRepository profileRepository;

    @Mock
    private RazorpayGateway razorpayGateway;

    @Mock
    private DreamService dreamService;

    @Mock
    private DreamPayoutService payoutService;

    @Test
    void onlyCapturedPaymentsAreMarkedPaid() throws Exception {
        Dream dream = new Dream("owner-1", "A trip", null, null, new BigDecimal("1000.00"));
        DreamContribution contribution = new DreamContribution(
                "dream-1", "A friend", new BigDecimal("150.00"), null, "PENDING", "order-1");
        contribution.setRazorpayOrderId("order-1");
        when(contributionRepository.findByRazorpayOrderIdForUpdate("order-1"))
                .thenReturn(Optional.of(contribution));
        when(razorpayGateway.fetchPayment("pay-1")).thenReturn(new ObjectMapper().readTree("""
                {"id":"pay-1","order_id":"order-1","amount":15000,"currency":"INR","captured":true,"status":"captured"}
                """));
        when(contributionRepository.findByRazorpayPaymentId("pay-1")).thenReturn(Optional.empty());
        when(dreamRepository.findById("dream-1")).thenReturn(Optional.of(dream));

        DreamPaymentService service = service();
        var result = service.verifyPayment(new DreamRequests.PaymentVerificationRequest(
                "order-1", "pay-1", "verified-signature"));

        assertEquals("PAID", result.status());
        assertEquals("PAID", contribution.getPaymentStatus());
        assertEquals("pay-1", contribution.getRazorpayPaymentId());
        verify(contributionRepository).save(contribution);
    }

    @Test
    void authorizedButUncapturedPaymentDoesNotIncreaseDreamProgress() throws Exception {
        DreamContribution contribution = new DreamContribution(
                "dream-1", "A friend", new BigDecimal("150.00"), null, "PENDING", "order-1");
        contribution.setRazorpayOrderId("order-1");
        when(contributionRepository.findByRazorpayOrderIdForUpdate("order-1"))
                .thenReturn(Optional.of(contribution));
        when(razorpayGateway.fetchPayment("pay-1")).thenReturn(new ObjectMapper().readTree("""
                {"id":"pay-1","order_id":"order-1","amount":15000,"currency":"INR","captured":false,"status":"authorized"}
                """));

        ApiException error = assertThrows(ApiException.class, () -> service().verifyPayment(
                new DreamRequests.PaymentVerificationRequest("order-1", "pay-1", "verified-signature")));

        assertEquals(HttpStatus.CONFLICT, error.getStatus());
        assertEquals("PENDING", contribution.getPaymentStatus());
        verify(contributionRepository, never()).save(contribution);
    }

    private DreamPaymentService service() {
        return new DreamPaymentService(
                dreamRepository, contributionRepository, payoutAccountRepository,
                profileRepository, razorpayGateway, dreamService, payoutService);
    }
}
