package app.wishora.wishlist;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class WishlistResponses {
    private WishlistResponses() {}

    public record WishlistSummary(
            String id,
            String title,
            String description,
            WishlistVisibility visibility,
            int itemCount,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record WishlistDetail(
            String id,
            String title,
            String description,
            WishlistVisibility visibility,
            List<Item> items,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record Item(
            String id,
            String wishlistId,
            String name,
            String description,
            String imageUrl,
            String productUrl,
            BigDecimal estimatedPrice,
            boolean purchased,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}
}
