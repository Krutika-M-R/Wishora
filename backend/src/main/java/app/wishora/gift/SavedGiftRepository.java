package app.wishora.gift;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedGiftRepository extends JpaRepository<SavedGift, String> {
    List<SavedGift> findAllByOwnerIdOrderByCreatedAtDesc(String ownerId);
    Optional<SavedGift> findByIdAndOwnerId(String id, String ownerId);
}
