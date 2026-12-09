package app.wishora.dream;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamPayoutAccountRepository extends JpaRepository<DreamPayoutAccount, String> {
    Optional<DreamPayoutAccount> findByOwnerId(String ownerId);
}
