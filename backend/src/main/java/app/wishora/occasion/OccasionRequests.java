package app.wishora.occasion;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class OccasionRequests {
    private OccasionRequests() {}

    public record CreateRequest(
            @NotBlank @Size(max = 30) String occasionType,
            @NotBlank @Size(max = 120) String title,
            @NotNull LocalDate occasionDate,
            @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Time must use HH:mm format")
            @Size(max = 10) String occasionTime,
            @Size(max = 300) String venue,
            boolean onlineEvent,
            @Size(max = 1000) String personalMessage,
            @Size(max = 1_000_000) String bannerUrl,
            @NotNull OccasionEnums.JoinPermission joinPermission,
            boolean approvalRequired,
            @NotNull OccasionEnums.Visibility visibility,
            @Size(max = 40) List<String> giftCategories,
            List<@Size(max = 100) String> wishlistIds
    ) {}

    public record GiftIdeaRequest(
            @NotBlank @Size(max = 160) String name
    ) {}

    public record GiftClaimRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @Size(max = 300) String message
    ) {}

    public record GuestGiftRequest(
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Size(max = 80) String contributorName,
            @Size(max = 300) String message
    ) {}
}
