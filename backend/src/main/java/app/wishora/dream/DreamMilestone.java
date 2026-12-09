package app.wishora.dream;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"DreamMilestones\"")
public class DreamMilestone {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"dreamId\"", nullable = false, columnDefinition = "text")
    private String dreamId;

    @Column(name = "\"percentage\"", nullable = false)
    private short percentage;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"celebratedAt\"")
    private LocalDateTime celebratedAt;

    protected DreamMilestone() {}

    public DreamMilestone(String dreamId, short percentage) {
        this.dreamId = dreamId;
        this.percentage = percentage;
    }

    public void celebrate() {
        if (celebratedAt == null) celebratedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getDreamId() { return dreamId; }
    public short getPercentage() { return percentage; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getCelebratedAt() { return celebratedAt; }
}
