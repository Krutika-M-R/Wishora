package app.wishora.wishlist;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.wishlist.WishlistRequests.ItemRequest;
import app.wishora.wishlist.WishlistRequests.WishlistRequest;
import app.wishora.wishlist.WishlistResponses.Item;
import app.wishora.wishlist.WishlistResponses.WishlistDetail;
import app.wishora.wishlist.WishlistResponses.WishlistSummary;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/wishlists")
public class WishlistController {
    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public ApiEnvelope<List<WishlistSummary>> list(@AuthenticationPrincipal String ownerId) {
        return ApiEnvelope.success(wishlistService.list(ownerId));
    }

    @PostMapping
    public ResponseEntity<ApiEnvelope<WishlistDetail>> create(
            @AuthenticationPrincipal String ownerId,
            @Valid @RequestBody WishlistRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(wishlistService.create(ownerId, request)));
    }

    @GetMapping("/{wishlistId}")
    public ApiEnvelope<WishlistDetail> get(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId
    ) {
        return ApiEnvelope.success(wishlistService.get(ownerId, wishlistId));
    }

    @GetMapping("/public/{wishlistId}")
    public ApiEnvelope<WishlistDetail> getPublic(@PathVariable String wishlistId) {
        return ApiEnvelope.success(wishlistService.getPublic(wishlistId));
    }

    @PutMapping("/{wishlistId}")
    public ApiEnvelope<WishlistDetail> update(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId,
            @Valid @RequestBody WishlistRequest request
    ) {
        return ApiEnvelope.success(wishlistService.update(ownerId, wishlistId, request));
    }

    @DeleteMapping("/{wishlistId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId
    ) {
        wishlistService.delete(ownerId, wishlistId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{wishlistId}/items")
    public ResponseEntity<ApiEnvelope<Item>> addItem(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId,
            @Valid @RequestBody ItemRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(wishlistService.addItem(ownerId, wishlistId, request)));
    }

    @PutMapping("/{wishlistId}/items/{itemId}")
    public ApiEnvelope<Item> updateItem(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId,
            @PathVariable String itemId,
            @Valid @RequestBody ItemRequest request
    ) {
        return ApiEnvelope.success(wishlistService.updateItem(ownerId, wishlistId, itemId, request));
    }

    @DeleteMapping("/{wishlistId}/items/{itemId}")
    public ResponseEntity<Void> deleteItem(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String wishlistId,
            @PathVariable String itemId
    ) {
        wishlistService.deleteItem(ownerId, wishlistId, itemId);
        return ResponseEntity.noContent().build();
    }
}
