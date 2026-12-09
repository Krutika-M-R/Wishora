package app.wishora.dream;

import app.wishora.common.exception.ApiException;
import app.wishora.auth.User;
import app.wishora.auth.UserRepository;
import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.dream.DreamRequests.DreamRequest;
import app.wishora.dream.DreamRequests.ContributionDecisionRequest;
import app.wishora.dream.DreamRequests.EditContributionRequest;
import app.wishora.dream.DreamRequests.ManualContributionRequest;
import app.wishora.dream.DreamRequests.OfflineContributionRequest;
import app.wishora.dream.DreamResponses.Contribution;
import app.wishora.dream.DreamResponses.DreamDetail;
import app.wishora.dream.DreamResponses.DreamSummary;
import app.wishora.dream.DreamResponses.DreamSupporter;
import app.wishora.dream.DreamResponses.Milestone;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;

@Service
public class DreamService {
    private final DreamRepository dreamRepository;
    private final DreamContributionRepository contributionRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final DreamMilestoneRepository milestoneRepository;

    public DreamService(
            DreamRepository dreamRepository,
            DreamContributionRepository contributionRepository,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            DreamMilestoneRepository milestoneRepository
    ) {
        this.dreamRepository = dreamRepository;
        this.contributionRepository = contributionRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.milestoneRepository = milestoneRepository;
    }

    @Transactional(readOnly = true)
    public List<DreamSummary> list(String ownerId) {
        return dreamRepository.findAllByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public DreamDetail create(String ownerId, DreamRequest request) {
        validateImage(request.imageUrl());
        Dream dream = new Dream(ownerId, request.title(), request.description(), request.imageUrl(),
                request.targetBudget());
        updateDream(dream, request);
        dream = dreamRepository.saveAndFlush(dream);
        return toDetail(dream, ownerId);
    }

    @Transactional(readOnly = true)
    public DreamDetail getOwned(String ownerId, String dreamId) {
        return toDetail(findOwned(ownerId, dreamId), ownerId);
    }

    @Transactional
    public DreamDetail update(String ownerId, String dreamId, DreamRequest request) {
        validateImage(request.imageUrl());
        Dream dream = findOwned(ownerId, dreamId);
        updateDream(dream, request);
        dream = dreamRepository.save(dream);
        recordMilestones(dream);
        return toDetail(dream, ownerId);
    }

    @Transactional
    public void delete(String ownerId, String dreamId) {
        dreamRepository.delete(findOwned(ownerId, dreamId));
    }

    @Transactional(readOnly = true)
    public DreamDetail getShared(String shareCode) {
        return getShared(shareCode, null);
    }

    @Transactional(readOnly = true)
    public DreamDetail getShared(String shareCode, String viewerId) {
        Dream dream = findByShareCode(shareCode);
        if (!dream.isPubliclyVisible() && !dream.getOwnerId().equals(viewerId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found.");
        }
        return toDetail(dream, viewerId);
    }

    @Transactional
    public DreamDetail addManualContribution(String shareCode, String viewerId, ManualContributionRequest request) {
        Dream dream = dreamRepository.findByShareCodeForUpdate(shareCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
        if (!dream.isPubliclyVisible() || dream.getOwnerId().equals(viewerId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found.");
        }
        if (ownerUpiId(dream) == null) {
            throw new ApiException(HttpStatus.CONFLICT, "UPI_NOT_CONFIGURED",
                    "The dream owner has not added a UPI ID yet.");
        }
        if (Boolean.TRUE.equals(request.anonymous()) && !dream.isAllowAnonymousContributions()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ANONYMOUS_CONTRIBUTIONS_DISABLED",
                    "The dream owner does not allow anonymous contributions.");
        }
        String reference = request.transactionReference().trim();
        ensureUniqueReference(reference);
        ensureGoalCapacity(dream, request.amount(), true);
        String contributorUserId = matchingProfileUserId(viewerId, request.contributorName());
        DreamContribution contribution = new DreamContribution(
                dream.getId(), request.contributorName(), request.amount(), request.message(),
                "PENDING", "UPI", reference, contributorUserId);
        contribution.setAnonymous(Boolean.TRUE.equals(request.anonymous()));
        saveContribution(contribution);
        return toDetail(dream, viewerId);
    }

    @Transactional
    public DreamDetail addOfflineContribution(String ownerId, String dreamId, OfflineContributionRequest request) {
        Dream dream = findOwnedForUpdate(ownerId, dreamId);
        String reference = normalizeReference(request.transactionReference());
        if (reference != null) ensureUniqueReference(reference);
        ensureGoalCapacity(dream, request.amount(), true);
        saveContribution(new DreamContribution(
                dreamId, request.contributorName(), request.amount(), request.message(),
                "CONFIRMED", "OFFLINE", reference));
        recordMilestones(dream);
        return toDetail(dream, ownerId);
    }

    @Transactional
    public DreamDetail decideContribution(
            String ownerId,
            String dreamId,
            String contributionId,
            ContributionDecisionRequest request
    ) {
        Dream dream = findOwnedForUpdate(ownerId, dreamId);
        DreamContribution contribution = contributionRepository
                .findByIdAndDreamIdForUpdate(contributionId, dreamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND",
                        "Contribution was not found."));
        if (!"PENDING".equals(contribution.getPaymentStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "CONTRIBUTION_ALREADY_REVIEWED",
                    "Only pending contributions can be confirmed or rejected.");
        }
        boolean confirmed = "CONFIRMED".equals(request.status());
        if (confirmed) {
            if (totalCollected(dreamId).add(contribution.getAmount()).compareTo(dream.getTargetBudget()) > 0) {
                throw new ApiException(HttpStatus.CONFLICT, "GOAL_AMOUNT_EXCEEDED",
                        "Confirming this contribution would exceed the dream target.");
            }
            contribution.confirm();
        } else {
            contribution.reject();
        }
        contributionRepository.save(contribution);
        if (confirmed) recordMilestones(dream);
        return toDetail(dream, ownerId);
    }

    @Transactional
    public void celebrateMilestone(String ownerId, String dreamId, int percentage) {
        findOwned(ownerId, dreamId);
        DreamMilestone milestone = milestoneRepository.findByDreamIdAndPercentage(dreamId, (short) percentage)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND",
                        "Dream milestone was not found."));
        milestone.celebrate();
        milestoneRepository.save(milestone);
    }

    @Transactional
    public void recordMilestones(Dream dream) {
        BigDecimal collected = totalCollected(dream.getId());
        for (int percentage : List.of(25, 50, 75, 100)) {
            BigDecimal threshold = dream.getTargetBudget()
                    .multiply(BigDecimal.valueOf(percentage))
                    .divide(BigDecimal.valueOf(100));
            if (collected.compareTo(threshold) >= 0
                    && !milestoneRepository.existsByDreamIdAndPercentage(dream.getId(), (short) percentage)) {
                milestoneRepository.saveAndFlush(new DreamMilestone(dream.getId(), (short) percentage));
            }
        }
    }

    @Transactional
    public DreamDetail editContribution(
            String ownerId,
            String dreamId,
            String contributionId,
            EditContributionRequest request
    ) {
        Dream dream = findOwnedForUpdate(ownerId, dreamId);
        DreamContribution contribution = contributionRepository
                .findByIdAndDreamIdForUpdate(contributionId, dreamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND",
                        "Contribution was not found."));
        if (!List.of("UPI", "OFFLINE").contains(contribution.getContributionSource())
                || !List.of("PENDING", "CONFIRMED").contains(contribution.getPaymentStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "CONTRIBUTION_NOT_EDITABLE",
                    "Only pending or confirmed UPI and offline contributions can be edited.");
        }
        String reference = normalizeReference(request.transactionReference());
        if ("UPI".equals(contribution.getContributionSource()) && reference == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "UPI contributions must keep a transaction reference.");
        }
        if (reference != null && (contribution.getTransactionReference() == null
                || !reference.equalsIgnoreCase(contribution.getTransactionReference()))) {
            ensureUniqueReference(reference);
        }
        BigDecimal collected = totalCollected(dreamId);
        if ("PENDING".equals(contribution.getPaymentStatus())) {
            BigDecimal pending = contributionRepository.totalPendingForDream(dreamId);
            collected = collected.add(pending == null ? BigDecimal.ZERO : pending)
                    .subtract(contribution.getAmount());
        } else {
            collected = collected.subtract(contribution.getAmount());
        }
        BigDecimal updatedTotal = collected.add(request.amount());
        if (updatedTotal.compareTo(dream.getTargetBudget()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GOAL_AMOUNT_EXCEEDED",
                    "The edited amount would exceed the dream target.");
        }
        contribution.updateDetails(
                request.contributorName(), request.amount(), request.message(), reference);
        saveContribution(contribution);
        return toDetail(dream, ownerId);
    }

    private Dream findOwned(String ownerId, String dreamId) {
        return dreamRepository.findByIdAndOwnerId(dreamId, ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
    }

    private Dream findByShareCode(String shareCode) {
        return dreamRepository.findByShareCode(shareCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
    }

    private DreamSummary toSummary(Dream dream) {
        BigDecimal paid = totalPaid(dream.getId());
        BigDecimal savings = totalSavings(dream.getId());
        BigDecimal collected = paid.add(savings);
        List<DreamContribution> contributions = contributionRepository
                .findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                        dream.getId(), List.of("PAID", "CONFIRMED"));
        List<String> contributorUserIds = contributions.stream()
                .map(DreamContribution::getContributorUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<String, UserProfile> profilesByUserId = new HashMap<>();
        if (!contributorUserIds.isEmpty()) {
            userProfileRepository.findAllByUserIdIn(contributorUserIds)
                    .forEach(profile -> profilesByUserId.put(profile.getUserId(), profile));
        }
        List<DreamSupporter> contributors = contributions.stream()
                .map(contribution -> {
                    UserProfile profile = contribution.getContributorUserId() == null
                            ? null : profilesByUserId.get(contribution.getContributorUserId());
                    String avatarUrl = profile != null
                            && profile.getDisplayName().equalsIgnoreCase(contribution.getContributorName())
                                    ? profile.getAvatarUrl() : null;
                    return new DreamSupporter(
                            contribution.getId(),
                            contribution.getContributorName(),
                            contribution.getAmount(),
                            avatarUrl);
                })
                .toList();
        return new DreamSummary(
                dream.getId(), dream.getTitle(), dream.getDescription(), dream.getImageUrl(),
                dream.getTargetBudget(), dream.getTargetDate(), collected, paid, savings,
                progress(collected, dream.getTargetBudget()), paymentsEnabled(dream),
                dream.isPubliclyVisible(), dream.isShowContributorNames(), dream.isShowContributionAmounts(),
                dream.isAllowAnonymousContributions(), dream.isShowSupporterMessages(), contributors,
                dream.getShareCode(), dream.getCreatedAt(), milestones(dream.getId()));
    }

    private String matchingProfileUserId(String userId, String contributorName) {
        if (userId == null) return null;
        return userProfileRepository.findByUserId(userId)
                .filter(profile -> profile.getDisplayName().equalsIgnoreCase(contributorName.trim()))
                .map(UserProfile::getUserId)
                .orElse(null);
    }

    private DreamDetail toDetail(Dream dream, String viewerId) {
        BigDecimal paid = totalPaid(dream.getId());
        BigDecimal savings = totalSavings(dream.getId());
        BigDecimal collected = paid.add(savings);
        boolean isOwner = viewerId != null && viewerId.equals(dream.getOwnerId());
        List<String> statuses = isOwner
                ? List.of("PENDING", "PLEDGED", "PAID", "CONFIRMED", "REJECTED", "SELF_SAVED")
                : List.of("PAID", "CONFIRMED");
        List<DreamContribution> records = contributionRepository
                .findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                        dream.getId(), statuses);
        List<String> contributorUserIds = records.stream()
                .map(DreamContribution::getContributorUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<String, UserProfile> profilesByUserId = new HashMap<>();
        if (!contributorUserIds.isEmpty()) {
            userProfileRepository.findAllByUserIdIn(contributorUserIds)
                    .forEach(profile -> profilesByUserId.put(profile.getUserId(), profile));
        }
        List<Contribution> contributions = records.stream()
                .map(item -> {
                    boolean nameVisible = isOwner || (dream.isShowContributorNames() && !item.isAnonymous());
                    UserProfile profile = item.getContributorUserId() == null
                            ? null : profilesByUserId.get(item.getContributorUserId());
                    String avatarUrl = nameVisible && profile != null
                            && profile.getDisplayName().equalsIgnoreCase(item.getContributorName())
                                    ? profile.getAvatarUrl() : null;
                    return new Contribution(
                            item.getId(),
                            nameVisible ? item.getContributorName() : "Anonymous supporter",
                            isOwner || dream.isShowContributionAmounts() ? item.getAmount() : null,
                            isOwner || dream.isShowSupporterMessages() ? item.getMessage() : null,
                            avatarUrl,
                            item.getContributionSource(), item.getCreatedAt(),
                            "PAID".equals(item.getPaymentStatus()) || "SELF_SAVED".equals(item.getPaymentStatus())
                                    ? "CONFIRMED" : "PLEDGED".equals(item.getPaymentStatus())
                                            ? "PENDING" : item.getPaymentStatus(),
                            isOwner ? item.getTransactionReference() : null,
                            isOwner && item.isAnonymous());
                })
                .toList();
        boolean amountsVisible = isOwner || dream.isShowContributionAmounts();
        return new DreamDetail(
                dream.getId(), dream.getTitle(), dream.getDescription(), dream.getImageUrl(),
                dream.getTargetBudget(), dream.getTargetDate(),
                amountsVisible ? collected : null, amountsVisible ? paid : null, amountsVisible ? savings : null,
                amountsVisible ? progress(collected, dream.getTargetBudget()) : null,
                paymentsEnabled(dream), ownerUpiId(dream), isOwner,
                dream.isPubliclyVisible(), dream.isShowContributorNames(), dream.isShowContributionAmounts(),
                dream.isAllowAnonymousContributions(), dream.isShowSupporterMessages(),
                dream.getShareCode(), dream.getCreatedAt(), contributions,
                amountsVisible ? milestones(dream.getId()) : List.of());
    }

    private List<Milestone> milestones(String dreamId) {
        return milestoneRepository.findAllByDreamIdOrderByPercentage(dreamId).stream()
                .map(item -> new Milestone(item.getPercentage(), item.getCreatedAt(),
                        item.getCelebratedAt() != null))
                .toList();
    }

    private static void updateDream(Dream dream, DreamRequest request) {
        dream.update(request.title(), request.description(), request.imageUrl(), request.targetBudget(),
                request.targetDate(), request.publiclyVisible(), request.showContributorNames(),
                request.showContributionAmounts(), request.allowAnonymousContributions(),
                request.showSupporterMessages());
    }

    private BigDecimal totalPaid(String dreamId) {
        BigDecimal total = contributionRepository.totalPaidForDream(dreamId);
        return total == null ? BigDecimal.ZERO : total;
    }

    private BigDecimal totalSavings(String dreamId) {
        BigDecimal total = contributionRepository.totalSelfSavedForDream(dreamId);
        return total == null ? BigDecimal.ZERO : total;
    }

    private boolean paymentsEnabled(Dream dream) {
        return ownerUpiId(dream) != null;
    }

    private String ownerUpiId(Dream dream) {
        return userRepository.findById(dream.getOwnerId())
                .map(User::getUpiId)
                .filter(value -> value != null && !value.isBlank())
                .orElse(null);
    }

    private BigDecimal totalCollected(String dreamId) {
        BigDecimal total = contributionRepository.totalForDream(dreamId);
        return total == null ? BigDecimal.ZERO : total;
    }

    private void ensureGoalCapacity(Dream dream, BigDecimal amount, boolean includePending) {
        BigDecimal collected = totalCollected(dream.getId());
        if (includePending) {
            BigDecimal pending = contributionRepository.totalPendingForDream(dream.getId());
            collected = collected.add(pending == null ? BigDecimal.ZERO : pending);
        }
        if (collected.add(amount).compareTo(dream.getTargetBudget()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GOAL_AMOUNT_EXCEEDED",
                    "Contribution exceeds the remaining amount needed for this dream.");
        }
    }

    private void ensureUniqueReference(String reference) {
        if (contributionRepository.existsByTransactionReferenceIgnoreCase(reference)) {
            throw duplicateReference();
        }
    }

    private DreamContribution saveContribution(DreamContribution contribution) {
        try {
            return contributionRepository.saveAndFlush(contribution);
        } catch (DataIntegrityViolationException exception) {
            if (contribution.getTransactionReference() != null) throw duplicateReference();
            throw exception;
        }
    }

    private Dream findOwnedForUpdate(String ownerId, String dreamId) {
        return dreamRepository.findByIdAndOwnerIdForUpdate(dreamId, ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Dream was not found."));
    }

    private static String normalizeReference(String reference) {
        return reference == null || reference.isBlank() ? null : reference.trim();
    }

    private static ApiException duplicateReference() {
        return new ApiException(HttpStatus.CONFLICT, "DUPLICATE_TRANSACTION_REFERENCE",
                "This transaction reference has already been recorded.");
    }

    private static BigDecimal progress(BigDecimal collected, BigDecimal target) {
        if (target.signum() <= 0) return BigDecimal.ZERO;
        return collected.multiply(BigDecimal.valueOf(100))
                .divide(target, 2, RoundingMode.HALF_UP)
                .min(BigDecimal.valueOf(100));
    }

    private static void validateImage(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) return;
        if (imageUrl.length() > 1_000_000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Dream image is too large.");
        }
        if (imageUrl.matches("(?i)^data:image/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$")) return;
        try {
            URI uri = URI.create(imageUrl);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null) return;
        } catch (IllegalArgumentException ignored) {
            // Report the same validation error for malformed and unsupported URLs.
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Dream image must be an HTTPS image URL or a JPEG/PNG image.");
    }
}
