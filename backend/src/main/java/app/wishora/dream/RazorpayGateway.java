package app.wishora.dream;

import app.wishora.common.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class RazorpayGateway {
    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.razorpay.com")
            .build();
    private final ObjectMapper objectMapper;
    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;

    public RazorpayGateway(
            ObjectMapper objectMapper,
            @Value("${RAZORPAY_KEY_ID:}") String keyId,
            @Value("${RAZORPAY_KEY_SECRET:}") String keySecret,
            @Value("${RAZORPAY_WEBHOOK_SECRET:}") String webhookSecret
    ) {
        this.objectMapper = objectMapper;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
    }

    public String keyId() {
        requireApiCredentials();
        return keyId;
    }

    public JsonNode createLinkedAccount(
            DreamRequests.PayoutAccountRequest request,
            String referenceId,
            String email
    ) {
        Map<String, Object> settlementAccount = Map.of(
                "method", "bank_account",
                "bank_account", Map.of(
                        "account_number", request.accountNumber(),
                        "beneficiary_name", request.legalName().trim(),
                        "code_type", "ifsc",
                        "code", request.ifsc().toUpperCase(),
                        "currency", "INR",
                        "is_default", true
                )
        );
        Map<String, Object> payload = Map.of(
                "type", "route",
                "tnc_accepted", true,
                "reference_id", referenceId,
                "legal_business_name", request.legalName().trim(),
                "business_type", "individual",
                "email", email,
                "phone", request.phone().trim(),
                "settlement_accounts", List.of(settlementAccount)
        );
        return post("/v2/accounts", payload, referenceId);
    }

    public JsonNode fetchLinkedAccount(String accountId) {
        return get("/v2/accounts/" + accountId);
    }

    public JsonNode createOrder(long amountPaise, String receipt, String accountId, long expiresAt) {
        Map<String, Object> transfer = Map.of(
                "account", accountId,
                "amount", amountPaise,
                "currency", "INR",
                "on_hold", false
        );
        return post("/v1/orders", Map.of(
                "amount", amountPaise,
                "currency", "INR",
                "receipt", receipt,
                "partial_payment", false,
                "expire_by", expiresAt,
                "transfers", List.of(transfer)
        ), null);
    }

    public JsonNode fetchPayment(String paymentId) {
        return get("/v1/payments/" + paymentId);
    }

    public void verifyCheckoutSignature(String orderId, String paymentId, String signature) {
        requireApiCredentials();
        verifySignature(keySecret, (orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8), signature,
                "Payment signature is invalid.");
    }

    public JsonNode parseVerifiedWebhook(byte[] body, String signature) {
        if (webhookSecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_NOT_CONFIGURED",
                    "Payment notifications are not configured.");
        }
        verifySignature(webhookSecret, body, signature, "Payment notification signature is invalid.");
        try {
            return objectMapper.readTree(body);
        } catch (IOException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WEBHOOK", "Payment notification is invalid.");
        }
    }

    public boolean isAccountReady(JsonNode account) {
        if (!"activated".equalsIgnoreCase(account.path("status").asText())) return false;
        JsonNode product = account.path("product_config");
        if (!"activated".equalsIgnoreCase(product.path("activation_status").asText())) return false;
        JsonNode settlementAccounts = product.path("active_configuration").path("settlement_accounts");
        if (!settlementAccounts.isArray() || settlementAccounts.isEmpty()) return false;
        for (JsonNode settlementAccount : settlementAccounts) {
            if (settlementAccount.path("active").asBoolean()
                    && "verified".equalsIgnoreCase(settlementAccount.path("verification_status").asText())) {
                return true;
            }
        }
        return false;
    }

    private JsonNode post(String path, Map<String, Object> payload) {
        return post(path, payload, null);
    }

    private JsonNode post(String path, Map<String, Object> payload, String idempotencyKey) {
        requireApiCredentials();
        try {
            JsonNode response = restClient.post()
                    .uri(path)
                    .headers(headers -> {
                        setBasicAuth(headers);
                        if (idempotencyKey != null) headers.set("Idempotency-Key", idempotencyKey);
                    })
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) throw providerError();
            return response;
        } catch (RestClientException exception) {
            throw providerError();
        }
    }

    private JsonNode get(String path) {
        requireApiCredentials();
        try {
            JsonNode response = restClient.get()
                    .uri(path)
                    .headers(this::setBasicAuth)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) throw providerError();
            return response;
        } catch (RestClientException exception) {
            throw providerError();
        }
    }

    private void setBasicAuth(HttpHeaders headers) {
        headers.setBasicAuth(keyId, keySecret);
    }

    private void requireApiCredentials() {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_NOT_CONFIGURED",
                    "Razorpay payments are not configured.");
        }
    }

    private ApiException providerError() {
        return new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_PROVIDER_ERROR",
                "Razorpay could not complete the request. Please try again.");
    }

    private static void verifySignature(String secret, byte[] payload, String signature, String message) {
        byte[] expected = hmac(secret, payload);
        byte[] supplied;
        try {
            supplied = HexFormat.of().parseHex(signature);
        } catch (IllegalArgumentException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_PAYMENT_SIGNATURE", message);
        }
        if (!MessageDigest.isEqual(expected, supplied)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_PAYMENT_SIGNATURE", message);
        }
    }

    private static byte[] hmac(String secret, byte[] payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(payload);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("HmacSHA256 is not available", exception);
        } catch (java.security.InvalidKeyException exception) {
            throw new IllegalStateException("Payment signature key is invalid", exception);
        }
    }
}
