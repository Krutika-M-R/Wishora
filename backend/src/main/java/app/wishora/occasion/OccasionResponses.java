package app.wishora.occasion;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class OccasionResponses {
    private OccasionResponses() {}

    public record OccasionDetail(
            String id,
            String occasionType,
            String title,
            LocalDate occasionDate,
            String occasionTime,
            String venue,
            boolean onlineEvent,
            String personalMessage,
            String bannerUrl,
            OccasionEnums.JoinPermission joinPermission,
            boolean approvalRequired,
            OccasionEnums.Visibility visibility,
            String inviteCode,
            String inviteUrl,
            List<String> giftCategories,
            List<String> wishlistIds,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            List<OccasionGiftItem> gifts
    ) {}

    public record OccasionGiftItem(
            String id,
            String name,
            String source,
            boolean claimed,
            String contributorName,
            String message,
            LocalDateTime createdAt,
            LocalDateTime claimedAt
    ) {}
}
