package app.wishora.dream;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DreamContributionRepository extends JpaRepository<DreamContribution, String> {
    List<DreamContribution> findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
            String dreamId,
            List<String> paymentStatuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select contribution from DreamContribution contribution "
            + "where contribution.id = :contributionId and contribution.dreamId = :dreamId")
    Optional<DreamContribution> findByIdAndDreamIdForUpdate(
            @Param("contributionId") String contributionId,
            @Param("dreamId") String dreamId
    );

    boolean existsByTransactionReferenceIgnoreCase(String transactionReference);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select contribution from DreamContribution contribution "
            + "where contribution.razorpayOrderId = :razorpayOrderId")
    Optional<DreamContribution> findByRazorpayOrderIdForUpdate(@Param("razorpayOrderId") String razorpayOrderId);

    Optional<DreamContribution> findByRazorpayPaymentId(String razorpayPaymentId);

    @Query("select coalesce(sum(contribution.amount), 0) from DreamContribution contribution "
            + "where contribution.dreamId = :dreamId "
            + "and contribution.paymentStatus in ('PAID', 'CONFIRMED', 'SELF_SAVED')")
    BigDecimal totalForDream(@Param("dreamId") String dreamId);

    @Query("select coalesce(sum(contribution.amount), 0) from DreamContribution contribution "
            + "where contribution.dreamId = :dreamId "
            + "and contribution.paymentStatus in ('PAID', 'CONFIRMED')")
    BigDecimal totalPaidForDream(@Param("dreamId") String dreamId);

    @Query("select coalesce(sum(contribution.amount), 0) from DreamContribution contribution "
            + "where contribution.dreamId = :dreamId and contribution.paymentStatus = 'SELF_SAVED'")
    BigDecimal totalSelfSavedForDream(@Param("dreamId") String dreamId);

    @Query("select coalesce(sum(contribution.amount), 0) from DreamContribution contribution "
            + "where contribution.dreamId = :dreamId and contribution.paymentStatus = 'PENDING' "
            + "and contribution.createdAt >= :cutoff")
    BigDecimal totalPendingForDream(
            @Param("dreamId") String dreamId,
            @Param("cutoff") LocalDateTime cutoff
    );

    @Query("select coalesce(sum(contribution.amount), 0) from DreamContribution contribution "
            + "where contribution.dreamId = :dreamId and contribution.paymentStatus = 'PENDING' "
            + "and contribution.contributionSource = 'UPI'")
    BigDecimal totalPendingForDream(@Param("dreamId") String dreamId);
}
