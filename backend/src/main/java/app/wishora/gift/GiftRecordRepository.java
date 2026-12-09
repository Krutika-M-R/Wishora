package app.wishora.gift;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GiftRecordRepository extends JpaRepository<GiftRecord, String> {
    List<GiftRecord> findAllByRecipientIdOrderByGiftDateDescCreatedAtDesc(String recipientId);
    List<GiftRecord> findAllBySenderIdOrderByGiftDateDescCreatedAtDesc(String senderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT gift FROM GiftRecord gift WHERE gift.id = :id")
    Optional<GiftRecord> findByIdForUpdate(@Param("id") String id);
}
