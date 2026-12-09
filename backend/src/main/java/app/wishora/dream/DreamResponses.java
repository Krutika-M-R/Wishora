package app.wishora.dream;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class DreamResponses {
    private DreamResponses() {}

    public record DreamSupporter(
            String id,
            String contributorName,
            BigDecimal amount,
            String avatarUrl
    ) {}

    public record Contribution(
            String id,
            String contributorName,
            BigDecimal amount,
            String message,
            String avatarUrl,
            String type,
            LocalDateTime createdAt,
            String status,
            String transactionReference,
            boolean anonymous
    ) {}

    public record Milestone(
            int percentage,
            LocalDateTime createdAt,
            boolean celebrated
    ) {}

    public record DreamDetail(
            String id,
            String title,
            String description,
            String imageUrl,
            BigDecimal targetBudget,
            LocalDate targetDate,
            BigDecimal collectedAmount,
            BigDecimal paidAmount,
            BigDecimal personalSavingsAmount,
            BigDecimal progress,
            boolean paymentsEnabled,
            String ownerUpiId,
            boolean isOwner,
            boolean publiclyVisible,
            boolean showContributorNames,
            boolean showContributionAmounts,
            boolean allowAnonymousContributions,
            boolean showSupporterMessages,
            String shareCode,
            LocalDateTime createdAt,
            List<Contribution> contributions,
            List<Milestone> milestones
    ) {}

    public record DreamSummary(
            String id,
            String title,
            String description,
            String imageUrl,
            BigDecimal targetBudget,
            LocalDate targetDate,
            BigDecimal collectedAmount,
            BigDecimal paidAmount,
            BigDecimal personalSavingsAmount,
            BigDecimal progress,
            boolean paymentsEnabled,
            boolean publiclyVisible,
            boolean showContributorNames,
            boolean showContributionAmounts,
            boolean allowAnonymousContributions,
            boolean showSupporterMessages,
            List<DreamSupporter> contributors,
            String shareCode,
            LocalDateTime createdAt,
            List<Milestone> milestones
    ) {}

    public record PayoutAccount(String status) {}

    public record PaymentOrder(
            String contributionId,
            String razorpayKeyId,
            String razorpayOrderId,
            long amount,
            String currency,
            String dreamTitle
    ) {}

    public record PaymentStatus(String status) {}
}
