package app.wishora.dream;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import app.wishora.common.exception.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class RazorpayGatewayTest {
    @Test
    void checkoutSignatureIsVerifiedWithTheSecret() throws Exception {
        RazorpayGateway gateway = new RazorpayGateway(
                new ObjectMapper(), "rzp_test_key", "test-secret", "webhook-secret");
        String signature = signature("test-secret", "order-1|pay-1");

        assertDoesNotThrow(() -> gateway.verifyCheckoutSignature("order-1", "pay-1", signature));
    }

    @Test
    void invalidCheckoutSignatureIsRejected() {
        RazorpayGateway gateway = new RazorpayGateway(
                new ObjectMapper(), "rzp_test_key", "test-secret", "webhook-secret");

        ApiException error = assertThrows(ApiException.class,
                () -> gateway.verifyCheckoutSignature("order-1", "pay-1", "00"));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
    }

    @Test
    void webhookSignatureUsesTheUnmodifiedRequestBody() throws Exception {
        RazorpayGateway gateway = new RazorpayGateway(
                new ObjectMapper(), "rzp_test_key", "test-secret", "webhook-secret");
        byte[] body = "{\"event\":\"payment.captured\"}".getBytes(StandardCharsets.UTF_8);

        var parsed = gateway.parseVerifiedWebhook(body, signature("webhook-secret", body));

        assertEquals("payment.captured", parsed.path("event").asText());
    }

    private static String signature(String secret, String message) throws Exception {
        return signature(secret, message.getBytes(StandardCharsets.UTF_8));
    }

    private static String signature(String secret, byte[] message) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(message));
    }
}
