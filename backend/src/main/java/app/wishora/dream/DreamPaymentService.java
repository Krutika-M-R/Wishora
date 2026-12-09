package app.wishora.dream;

import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.common.exception.ApiException;
import app.wishora.dream.DreamRequests.PaymentOrderRequest;
import app.wishora.dream.DreamRequests.PaymentVerificationRequest;
import app.wishora.dream.DreamRequests.PersonalSavingsRequest;
import app.wishora.dream.DreamResponses.PaymentOrder;
import app.wishora.dream.DreamResponses.PaymentStatus;
import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DreamPaymentService {
    private static final long ORDER_LIFETIME_SECONDS = 15 * 60;
    private static final BigDecimal MAX_PAYMENT = new BigDecimal("100000.00");

    private final DreamRepository dreamRepository;
    private final DreamContributionRepository contributionRepository;
    private final DreamPayoutAccountRepository payoutAccountRepository;
    private final UserProfileRepository profileRepository;
    private final RazorpayGateway razorpayGateway;
    private final DreamService dreamService;
    private final DreamPayoutService payoutService;

    public DreamPaymentService(
            DreamRepository dreamRepository,
            DreamContributionRepository contributionRepository,
            DreamPayoutAccountRepository payoutAccountRepository,
            UserProfileRepository profileRepository,
            RazorpayGateway razorpayGateway,
            DreamService dreamService,
            DreamPayoutService payoutService
    ) {
        this.dreamRepository = dreamRepository;
        this.contributionRepository = contributionRepository;
        this.payoutAccountRepository = payoutAccountRepository;
        this.profileRepository = profileRepository;
        this.razorpayGateway = razorpayGateway;
        this.dreamService = dreamService;
        this.payoutService = payoutService;
    }

    @Transactional
    public PaymentOrder createOrder(String shareCode, String contributorId, PaymentOrderRequest request) {
        Dream dream = dreamRepository.findByShareCodeForUpdate(shareCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
        if (dream.getOwnerId().equals(contributorId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_PAYMENT_NOT_ALLOWED",
                    "Use personal savings to update your own dream without paying yourself.");
        }
        DreamPayoutAccount payoutAccount = payoutAccountRepository.findByOwnerId(dream.getOwnerId())
                .filter(account -> "ACTIVE".equals(account.getStatus())
                        && account.getRazorpayAccountId() != null)
                .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "PAYOUT_ACCOUNT_NOT_READY",
                        "The dream owner has not finished setting up payouts."));
        JsonNode providerAccount = razorpayGateway.fetchLinkedAccount(payoutAccount.getRazorpayAccountId());
        boolean payoutReady = razorpayGateway.isAccountReady(providerAccount);
        payoutService.updateStatus(dream.getOwnerId(), payoutReady);
        if (!payoutReady) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYOUT_ACCOUNT_NOT_READY",
                    "The dream owner's payout account is awaiting Razorpay verification.");
        }

        long amountPaise = toPaise(request.amount());
        BigDecimal collected = totalCollected(dream.getId());
        BigDecimal pending = contributionRepository.totalPendingForDream(
                dream.getId(), LocalDateTime.now(ZoneOffset.UTC).minusSeconds(ORDER_LIFETIME_SECONDS));
        if (collected.add(pending).add(request.amount()).compareTo(dream.getTargetBudget()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GOAL_AMOUNT_EXCEEDED",
                    "Contribution exceeds the remaining amount needed for this dream.");
        }

        DreamContribution contribution = contributionRepository.saveAndFlush(new DreamContribution(
                dream.getId(), request.contributorName(), request.amount(), request.message(), "PENDING", null));
        JsonNode order = razorpayGateway.createOrder(
                amountPaise,
                contribution.getId(),
                payoutAccount.getRazorpayAccountId(),
                Instant.now().plusSeconds(ORDER_LIFETIME_SECONDS).getEpochSecond());
        String orderId = order.path("id").asText();
        if (orderId.isBlank()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_PROVIDER_ERROR",
                    "Razorpay did not return a payment order.");
        }
        contribution.setRazorpayOrderId(orderId);
        contributionRepository.save(contribution);
        return new PaymentOrder(
                contribution.getId(), razorpayGateway.keyId(), orderId, amountPaise, "INR", dream.getTitle());
    }

    @Transactional
    public PaymentStatus verifyPayment(PaymentVerificationRequest request) {
        DreamContribution contribution = contributionRepository.findByRazorpayOrderIdForUpdate(request.razorpayOrderId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND",
                        "The payment order was not found."));
        if ("PAID".equals(contribution.getPaymentStatus())) {
            if (request.razorpayPaymentId().equals(contribution.getRazorpayPaymentId())) {
                return new PaymentStatus("PAID");
            }
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_COMPLETED",
                    "This payment order has already been completed.");
        }
        if (!"PENDING".equals(contribution.getPaymentStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_NOT_PENDING", "This payment is no longer pending.");
        }

        razorpayGateway.verifyCheckoutSignature(
                contribution.getRazorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature());
        JsonNode payment = razorpayGateway.fetchPayment(request.razorpayPaymentId());
        validateCapturedPayment(contribution, payment, request.razorpayOrderId(), request.razorpayPaymentId());
        markPaid(contribution, request.razorpayPaymentId());
        return new PaymentStatus("PAID");
    }

    @Transactional
    public void processWebhook(byte[] body, String signature) {
        JsonNode webhook = razorpayGateway.parseVerifiedWebhook(body, signature);
        String event = webhook.path("event").asText();
        if (!"payment.captured".equals(event) && !"payment.failed".equals(event)) return;

        JsonNode payment = webhook.path("payload").path("payment").path("entity");
        String orderId = payment.path("order_id").asText();
        String paymentId = payment.path("id").asText();
        if (orderId.isBlank() || paymentId.isBlank()) return;

        DreamContribution contribution = contributionRepository.findByRazorpayOrderIdForUpdate(orderId).orElse(null);
        if (contribution == null) return;
        if ("payment.failed".equals(event)) {
            contribution.markFailed();
            contributionRepository.save(contribution);
            return;
        }
        if (!payment.path("captured").asBoolean()
                || payment.path("amount").asLong(-1) != toPaise(contribution.getAmount())
                || !"INR".equals(payment.path("currency").asText())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_WEBHOOK", "Payment notification is inconsistent.");
        }
        markPaid(contribution, paymentId);
    }

    @Transactional
    public DreamResponses.DreamDetail addPersonalSavings(
            String ownerId,
            String dreamId,
            PersonalSavingsRequest request
    ) {
        Dream dream = dreamRepository.findByIdAndOwnerIdForUpdate(dreamId, ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
        BigDecimal pending = contributionRepository.totalPendingForDream(dreamId);
        if (totalCollected(dreamId).add(pending).add(request.amount()).compareTo(dream.getTargetBudget()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GOAL_AMOUNT_EXCEEDED",
                    "Savings exceed the remaining amount needed for this dream.");
        }
        UserProfile profile = profileRepository.findByUserId(ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_REQUIRED",
                        "Complete your profile before adding personal savings."));
        contributionRepository.saveAndFlush(new DreamContribution(
                dreamId, profile.getDisplayName(), request.amount(), request.message(),
                "SELF_SAVED", "PERSONAL_SAVING", null));
        dreamService.recordMilestones(dream);
        return dreamService.getOwned(ownerId, dreamId);
    }

    private void markPaid(DreamContribution contribution, String paymentId) {
        DreamContribution existing = contributionRepository.findByRazorpayPaymentId(paymentId).orElse(null);
        if (existing != null && !existing.getId().equals(contribution.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_USED",
                    "This payment has already been applied.");
        }
        contribution.markPaid(paymentId);
        contributionRepository.save(contribution);
        Dream dream = dreamRepository.findById(contribution.getDreamId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
        dreamService.recordMilestones(dream);
    }

    private void validateCapturedPayment(
            DreamContribution contribution,
            JsonNode payment,
            String orderId,
            String paymentId
    ) {
        if (!orderId.equals(payment.path("order_id").asText())
                || !paymentId.equals(payment.path("id").asText())
                || payment.path("amount").asLong(-1) != toPaise(contribution.getAmount())
                || !"INR".equals(payment.path("currency").asText())
                || !payment.path("captured").asBoolean()
                || !"captured".equals(payment.path("status").asText())) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_NOT_CAPTURED",
                    "Razorpay has not confirmed this payment as captured.");
        }
    }

    private BigDecimal totalCollected(String dreamId) {
        BigDecimal total = contributionRepository.totalForDream(dreamId);
        return total == null ? BigDecimal.ZERO : total;
    }

    private static long toPaise(BigDecimal amount) {
        try {
            return amount.movePointRight(2).longValueExact();
        } catch (ArithmeticException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Amount must use paise precision.");
        }
    }
}
