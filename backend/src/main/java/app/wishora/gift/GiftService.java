package app.wishora.gift;

import app.wishora.common.exception.ApiException;
import app.wishora.gift.GiftRequests.SaveGiftRequest;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GiftService {
    private final SavedGiftRepository savedGiftRepository;

    public GiftService(SavedGiftRepository savedGiftRepository) {
        this.savedGiftRepository = savedGiftRepository;
    }

    public GiftSearchResponse search(String query, String category, GiftStore requestedStore) {
        String normalizedQuery = query == null ? "" : query.trim();
        String normalizedCategory = category == null ? "" : category.trim();
        String searchTerms = String.join(" ", List.of(normalizedCategory, normalizedQuery).stream()
                .filter(term -> !term.isBlank())
                .toList());
        String encodedTerms = URLEncoder.encode(searchTerms, StandardCharsets.UTF_8);
        List<GiftSearchResponse.StoreSearch> stores = List.of(
                new GiftSearchResponse.StoreSearch(
                        GiftStore.AMAZON, "Amazon",
                        "https://www.amazon.in/s?k=" + encodedTerms, false,
                        "Product feed unavailable; search Amazon directly."),
                new GiftSearchResponse.StoreSearch(
                        GiftStore.MYNTRA, "Myntra",
                        "https://www.myntra.com/search?q=" + encodedTerms, false,
                        "Product feed unavailable; search Myntra directly."),
                new GiftSearchResponse.StoreSearch(
                        GiftStore.FLIPKART, "Flipkart",
                        "https://www.flipkart.com/search?q=" + encodedTerms, false,
                        "Product feed unavailable; search Flipkart directly."),
                new GiftSearchResponse.StoreSearch(
                        GiftStore.MEESHO, "Meesho",
                        "https://www.meesho.com/search?q=" + encodedTerms, false,
                        "Product feed unavailable; search Meesho directly.")
        ).stream()
                .filter(store -> requestedStore == null || requestedStore == store.store())
                .toList();

        return new GiftSearchResponse(
                normalizedQuery,
                normalizedCategory,
                GiftCategories.ALL,
                GiftCategories.POPULAR_SEARCHES,
                false,
                "Live product listings require authorized store APIs or affiliate feeds. No products are fabricated.",
                stores
        );
    }

    @Transactional(readOnly = true)
    public List<SavedGiftResponse> listSaved(String ownerId) {
        return savedGiftRepository.findAllByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
                .map(GiftService::toResponse)
                .toList();
    }

    @Transactional
    public SavedGiftResponse save(String ownerId, SaveGiftRequest request) {
        validateStoreDomain(request.store(), request.productUrl());
        SavedGift gift = savedGiftRepository.save(new SavedGift(
                ownerId,
                request.title().trim(),
                request.store(),
                request.productUrl().trim(),
                request.estimatedPrice()
        ));
        return toResponse(gift);
    }

    @Transactional
    public void delete(String ownerId, String giftId) {
        SavedGift gift = savedGiftRepository.findByIdAndOwnerId(giftId, ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Saved gift was not found."));
        savedGiftRepository.delete(gift);
    }

    private void validateStoreDomain(GiftStore store, String productUrl) {
        String host;
        try {
            host = java.net.URI.create(productUrl).getHost();
        } catch (IllegalArgumentException exception) {
            host = null;
        }
        boolean allowed = host != null && switch (store) {
            case AMAZON -> host.equalsIgnoreCase("amazon.in") || host.toLowerCase().endsWith(".amazon.in");
            case MYNTRA -> host.equalsIgnoreCase("myntra.com") || host.toLowerCase().endsWith(".myntra.com");
            case FLIPKART -> host.equalsIgnoreCase("flipkart.com") || host.toLowerCase().endsWith(".flipkart.com");
            case MEESHO -> host.equalsIgnoreCase("meesho.com") || host.toLowerCase().endsWith(".meesho.com");
        };
        if (!allowed) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Product URL must belong to the selected store.");
        }
    }

    private static SavedGiftResponse toResponse(SavedGift gift) {
        return new SavedGiftResponse(
                gift.getId(), gift.getTitle(), gift.getStore(), gift.getProductUrl(),
                gift.getEstimatedPrice(), gift.getCreatedAt());
    }

    public record SavedGiftResponse(
            String id,
            String title,
            GiftStore store,
            String productUrl,
            java.math.BigDecimal estimatedPrice,
            java.time.LocalDateTime createdAt
    ) {}
}
