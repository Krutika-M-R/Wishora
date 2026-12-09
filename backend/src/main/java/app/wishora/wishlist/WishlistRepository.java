package app.wishora.wishlist;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WishlistRepository extends JpaRepository<Wishlist, String> {
    List<Wishlist> findAllByOwnerIdOrderByCreatedAtDesc(String ownerId);

    Optional<Wishlist> findByIdAndOwnerId(String id, String ownerId);

    Optional<Wishlist> findByIdAndVisibility(String id, WishlistVisibility visibility);
}
