package app.wishora.wishlist;

import app.wishora.common.exception.ApiException;
import app.wishora.wishlist.WishlistRequests.ItemRequest;
import app.wishora.wishlist.WishlistRequests.WishlistRequest;
import app.wishora.wishlist.WishlistResponses.Item;
import app.wishora.wishlist.WishlistResponses.WishlistDetail;
import app.wishora.wishlist.WishlistResponses.WishlistSummary;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WishlistService {
    private final WishlistRepository wishlistRepository;
    private final WishlistItemRepository itemRepository;

    public WishlistService(WishlistRepository wishlistRepository, WishlistItemRepository itemRepository) {
        this.wishlistRepository = wishlistRepository;
        this.itemRepository = itemRepository;
    }

    @Transactional(readOnly = true)
    public List<WishlistSummary> list(String ownerId) {
        return wishlistRepository.findAllByOwnerIdOrderByCreatedAtDesc(ownerId).stream()
                .map(wishlist -> summary(wishlist,
                        itemRepository.findAllByWishlistIdOrderByCreatedAtAsc(wishlist.getId()).size()))
                .toList();
    }

    @Transactional
    public WishlistDetail create(String ownerId, WishlistRequest request) {
        Wishlist wishlist = wishlistRepository.save(
                new Wishlist(ownerId, request.title().trim(), request.description(), request.visibility()));
        return detail(wishlist);
    }

    @Transactional(readOnly = true)
    public WishlistDetail get(String ownerId, String wishlistId) {
        return detail(ownedWishlist(ownerId, wishlistId));
    }

    @Transactional(readOnly = true)
    public WishlistDetail getPublic(String wishlistId) {
        Wishlist wishlist = wishlistRepository.findByIdAndVisibility(wishlistId, WishlistVisibility.PUBLIC)
                .orElseThrow(this::notFound);
        return detail(wishlist);
    }

    @Transactional
    public WishlistDetail update(String ownerId, String wishlistId, WishlistRequest request) {
        Wishlist wishlist = ownedWishlist(ownerId, wishlistId);
        wishlist.update(request.title().trim(), request.description(), request.visibility());
        return detail(wishlistRepository.save(wishlist));
    }

    @Transactional
    public void delete(String ownerId, String wishlistId) {
        wishlistRepository.delete(ownedWishlist(ownerId, wishlistId));
    }

    @Transactional
    public Item addItem(String ownerId, String wishlistId, ItemRequest request) {
        ownedWishlist(ownerId, wishlistId);
        return toItem(itemRepository.save(new WishlistItem(wishlistId, request)));
    }

    @Transactional
    public Item updateItem(String ownerId, String wishlistId, String itemId, ItemRequest request) {
        ownedWishlist(ownerId, wishlistId);
        WishlistItem item = itemRepository.findByIdAndWishlistId(itemId, wishlistId)
                .orElseThrow(this::notFound);
        item.update(request);
        return toItem(itemRepository.save(item));
    }

    @Transactional
    public void deleteItem(String ownerId, String wishlistId, String itemId) {
        ownedWishlist(ownerId, wishlistId);
        WishlistItem item = itemRepository.findByIdAndWishlistId(itemId, wishlistId)
                .orElseThrow(this::notFound);
        itemRepository.delete(item);
    }

    private Wishlist ownedWishlist(String ownerId, String wishlistId) {
        return wishlistRepository.findByIdAndOwnerId(wishlistId, ownerId).orElseThrow(this::notFound);
    }

    private WishlistDetail detail(Wishlist wishlist) {
        List<Item> items = itemRepository.findAllByWishlistIdOrderByCreatedAtAsc(wishlist.getId()).stream()
                .map(WishlistService::toItem)
                .toList();
        return new WishlistDetail(
                wishlist.getId(),
                wishlist.getTitle(),
                wishlist.getDescription(),
                wishlist.getVisibility(),
                items,
                wishlist.getCreatedAt(),
                wishlist.getUpdatedAt()
        );
    }

    private WishlistSummary summary(Wishlist wishlist, int itemCount) {
        return new WishlistSummary(
                wishlist.getId(),
                wishlist.getTitle(),
                wishlist.getDescription(),
                wishlist.getVisibility(),
                itemCount,
                wishlist.getCreatedAt(),
                wishlist.getUpdatedAt()
        );
    }

    private static Item toItem(WishlistItem item) {
        return new Item(
                item.getId(),
                item.getWishlistId(),
                item.getName(),
                item.getDescription(),
                item.getImageUrl(),
                item.getProductUrl(),
                item.getEstimatedPrice(),
                item.isPurchased(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }

    private ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Wishlist or item was not found.");
    }
}
