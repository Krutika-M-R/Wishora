package app.wishora.occasion;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OccasionRepository extends JpaRepository<Occasion, String> {
    List<Occasion> findAllByOwnerIdOrderByOccasionDateAsc(String ownerId);
    Optional<Occasion> findByIdAndOwnerId(String id, String ownerId);
    Optional<Occasion> findByInviteCode(String inviteCode);
}
