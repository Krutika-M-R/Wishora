package app.wishora.occasion;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OccasionGiftRepository extends JpaRepository<OccasionGift, String> {
    List<OccasionGift> findAllByOccasionIdOrderByCreatedAtAsc(String occasionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select gift from OccasionGift gift where gift.id = :giftId and gift.occasionId = :occasionId")
    Optional<OccasionGift> findByIdAndOccasionIdForUpdate(
            @Param("giftId") String giftId,
            @Param("occasionId") String occasionId
    );
}
