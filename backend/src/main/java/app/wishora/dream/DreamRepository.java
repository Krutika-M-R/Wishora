package app.wishora.dream;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamRepository extends JpaRepository<Dream, String> {
    List<Dream> findAllByOwnerIdOrderByCreatedAtDesc(String ownerId);
    Optional<Dream> findByIdAndOwnerId(String id, String ownerId);
    Optional<Dream> findByShareCode(String shareCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select dream from Dream dream where dream.id = :dreamId and dream.ownerId = :ownerId")
    Optional<Dream> findByIdAndOwnerIdForUpdate(
            @Param("dreamId") String dreamId,
            @Param("ownerId") String ownerId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select dream from Dream dream where dream.shareCode = :shareCode")
    Optional<Dream> findByShareCodeForUpdate(@Param("shareCode") String shareCode);
}
