package app.wishora.dream;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamMilestoneRepository extends JpaRepository<DreamMilestone, String> {
    List<DreamMilestone> findAllByDreamIdOrderByPercentage(String dreamId);

    Optional<DreamMilestone> findByDreamIdAndPercentage(String dreamId, short percentage);

    boolean existsByDreamIdAndPercentage(String dreamId, short percentage);
}
