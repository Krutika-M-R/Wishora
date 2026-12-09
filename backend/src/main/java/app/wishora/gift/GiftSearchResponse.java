package app.wishora.gift;

import java.util.List;

public record GiftSearchResponse(
        String query,
        String category,
        List<String> categories,
        List<String> popularSearches,
        boolean catalogAvailable,
        String catalogMessage,
        List<StoreSearch> stores
) {
    public record StoreSearch(
            GiftStore store,
            String displayName,
            String searchUrl,
            boolean catalogAvailable,
            String message
    ) {}
}
