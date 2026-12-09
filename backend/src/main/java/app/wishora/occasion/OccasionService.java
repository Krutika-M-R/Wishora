package app.wishora.occasion;

import app.wishora.common.exception.ApiException;
import app.wishora.occasion.OccasionEnums.Visibility;
import app.wishora.occasion.OccasionRequests.CreateRequest;
import app.wishora.occasion.OccasionRequests.GiftClaimRequest;
import app.wishora.occasion.OccasionRequests.GiftIdeaRequest;
import app.wishora.occasion.OccasionRequests.GuestGiftRequest;
import app.wishora.occasion.OccasionResponses.OccasionDetail;
import app.wishora.occasion.OccasionResponses.OccasionGiftItem;
import app.wishora.wishlist.WishlistRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OccasionService {
    private final OccasionRepository occasionRepository;
    private final OccasionGiftRepository occasionGiftRepository;
    private final WishlistRepository wishlistRepository;
    private final JdbcTemplate jdbcTemplate;

    public OccasionService(
            OccasionRepository occasionRepository,
            OccasionGiftRepository occasionGiftRepository,
            WishlistRepository wishlistRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.occasionRepository = occasionRepository;
        this.occasionGiftRepository = occasionGiftRepository;
        this.wishlistRepository = wishlistRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public List<OccasionDetail> list(String ownerId) {
        return occasionRepository.findAllByOwnerIdOrderByOccasionDateAsc(ownerId).stream()
                .map(occasion -> detail(occasion))
                .toList();
    }

    @Transactional
    public OccasionDetail create(String ownerId, CreateRequest request) {
        validateDate(request);

        Occasion occasion = occasionRepository.saveAndFlush(new Occasion(
                ownerId,
                request.occasionType().trim(),
                request.title().trim(),
                request.occasionDate(),
                blankToNull(request.occasionTime()),
                blankToNull(request.venue()),
                request.onlineEvent(),
                blankToNull(request.personalMessage()),
                blankToNull(request.bannerUrl()),
                request.joinPermission(),
                request.approvalRequired(),
                request.visibility()
        ));

        saveAssociations(ownerId, occasion.getId(), request);
        return detail(occasion);
    }

    @Transactional
    public OccasionDetail update(String ownerId, String occasionId, CreateRequest request) {
        validateDate(request);
        Occasion occasion = owned(ownerId, occasionId);
        validateWishlistOwnership(ownerId, request);
        occasion.update(request);
        occasionRepository.saveAndFlush(occasion);
        jdbcTemplate.update("DELETE FROM \"OccasionWishlists\" WHERE \"occasionId\" = ?", occasionId);
        jdbcTemplate.update("DELETE FROM \"OccasionGiftCategories\" WHERE \"occasionId\" = ?", occasionId);
        saveAssociations(ownerId, occasionId, request);
        return detail(occasion);
    }

    @Transactional(readOnly = true)
    public OccasionDetail get(String ownerId, String occasionId) {
        return detail(owned(ownerId, occasionId));
    }

    @Transactional(readOnly = true)
    public OccasionDetail getByInvite(String inviteCode) {
        Occasion occasion = occasionRepository.findByInviteCode(inviteCode)
                .orElseThrow(this::notFound);
        return detail(occasion);
    }

    @Transactional
    public OccasionGiftItem addGiftIdea(String ownerId, String occasionId, GiftIdeaRequest request) {
        owned(ownerId, occasionId);
        return giftItem(occasionGiftRepository.saveAndFlush(
                new OccasionGift(occasionId, request.name())));
    }

    @Transactional
    public void deleteGiftIdea(String ownerId, String occasionId, String giftId) {
        owned(ownerId, occasionId);
        OccasionGift gift = occasionGiftRepository.findByIdAndOccasionIdForUpdate(giftId, occasionId)
                .orElseThrow(this::notFound);
        if (gift.isClaimed()) {
            throw new ApiException(HttpStatus.CONFLICT, "GIFT_ALREADY_CLAIMED",
                    "A claimed gift cannot be removed.");
        }
        occasionGiftRepository.delete(gift);
    }

    @Transactional
    public OccasionGiftItem claimGift(String inviteCode, String giftId, GiftClaimRequest request) {
        Occasion occasion = invite(inviteCode);
        OccasionGift gift = occasionGiftRepository.findByIdAndOccasionIdForUpdate(giftId, occasion.getId())
                .orElseThrow(this::notFound);
        if (gift.isClaimed()) {
            throw new ApiException(HttpStatus.CONFLICT, "GIFT_ALREADY_CLAIMED",
                    "This gift has already been claimed.");
        }
        gift.claim(request.contributorName(), request.message());
        return giftItem(occasionGiftRepository.saveAndFlush(gift));
    }

    @Transactional
    public OccasionGiftItem addGuestGift(String inviteCode, GuestGiftRequest request) {
        Occasion occasion = invite(inviteCode);
        OccasionGift gift = new OccasionGift(
                occasion.getId(), request.name(), request.contributorName(), request.message());
        return giftItem(occasionGiftRepository.saveAndFlush(gift));
    }

    @Transactional
    public void delete(String ownerId, String occasionId) {
        occasionRepository.delete(owned(ownerId, occasionId));
    }

    private Occasion owned(String ownerId, String occasionId) {
        return occasionRepository.findByIdAndOwnerId(occasionId, ownerId).orElseThrow(this::notFound);
    }

    private void validateDate(CreateRequest request) {
        if (request.occasionDate().isBefore(java.time.LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Occasion date cannot be in the past.");
        }
    }

    private void validateWishlistOwnership(String ownerId, CreateRequest request) {
        for (String wishlistId : request.wishlistIds() == null ? List.<String>of() : request.wishlistIds()) {
            if (wishlistRepository.findByIdAndOwnerId(wishlistId, ownerId).isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                        "One or more wishlists do not belong to you.");
            }
        }
    }

    private void saveAssociations(String ownerId, String occasionId, CreateRequest request) {
        validateWishlistOwnership(ownerId, request);
        for (String wishlistId : request.wishlistIds() == null ? List.<String>of() : request.wishlistIds()) {
            jdbcTemplate.update(
                    "INSERT INTO \"OccasionWishlists\" (\"occasionId\", \"wishlistId\") VALUES (?, ?)",
                    occasionId, wishlistId);
        }

        for (String category : request.giftCategories() == null ? List.<String>of() : request.giftCategories()) {
            if (!category.isBlank()) {
                jdbcTemplate.update(
                        "INSERT INTO \"OccasionGiftCategories\" (\"occasionId\", \"category\") VALUES (?, ?)",
                        occasionId, category.trim());
            }
        }
    }

    private OccasionDetail detail(Occasion occasion) {
        List<String> wishlistIds = jdbcTemplate.queryForList(
                "SELECT \"wishlistId\" FROM \"OccasionWishlists\" WHERE \"occasionId\" = ?",
                String.class, occasion.getId());
        List<String> categories = jdbcTemplate.queryForList(
                "SELECT \"category\" FROM \"OccasionGiftCategories\" WHERE \"occasionId\" = ?",
                String.class, occasion.getId());
        return new OccasionDetail(
                occasion.getId(),
                occasion.getOccasionType(),
                occasion.getTitle(),
                occasion.getOccasionDate(),
                occasion.getOccasionTime(),
                occasion.getVenue(),
                occasion.isOnlineEvent(),
                occasion.getPersonalMessage(),
                occasion.getBannerUrl(),
                occasion.getJoinPermission(),
                occasion.isApprovalRequired(),
                occasion.getVisibility(),
                occasion.getInviteCode(),
                "/invite/" + occasion.getInviteCode(),
                categories,
                wishlistIds,
                occasion.getCreatedAt(),
                occasion.getUpdatedAt(),
                occasionGiftRepository.findAllByOccasionIdOrderByCreatedAtAsc(occasion.getId()).stream()
                        .map(this::giftItem)
                        .toList()
        );
    }

    private Occasion invite(String inviteCode) {
        return occasionRepository.findByInviteCode(inviteCode).orElseThrow(this::notFound);
    }

    private OccasionGiftItem giftItem(OccasionGift gift) {
        return new OccasionGiftItem(
                gift.getId(),
                gift.getName(),
                gift.getSource(),
                gift.isClaimed(),
                gift.getContributorName(),
                gift.getMessage(),
                gift.getCreatedAt(),
                gift.getClaimedAt()
        );
    }

    private ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Occasion was not found.");
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
