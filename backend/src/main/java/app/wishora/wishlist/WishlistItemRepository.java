package app.wishora.wishlist;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WishlistItemRepository extends JpaRepository<WishlistItem, String> {
    List<WishlistItem> findAllByWishlistIdOrderByCreatedAtAsc(String wishlistId);

    Optional<WishlistItem> findByIdAndWishlistId(String id, String wishlistId);
}
