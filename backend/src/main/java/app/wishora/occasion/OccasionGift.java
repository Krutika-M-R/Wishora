package app.wishora.occasion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"OccasionGifts\"")
public class OccasionGift {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"occasionId\"", nullable = false, columnDefinition = "text")
    private String occasionId;

    @Column(name = "\"name\"", nullable = false, length = 160)
    private String name;

    @Column(name = "\"source\"", nullable = false, length = 20)
    private String source;

    @Column(name = "\"contributorName\"", length = 80)
    private String contributorName;

    @Column(name = "\"message\"", length = 300)
    private String message;

    @Column(name = "\"claimedAt\"")
    private LocalDateTime claimedAt;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected OccasionGift() {}

    public OccasionGift(String occasionId, String name) {
        this.occasionId = occasionId;
        this.name = name.trim();
        this.source = "OWNER";
    }

    public OccasionGift(String occasionId, String name, String contributorName, String message) {
        this.occasionId = occasionId;
        this.name = name.trim();
        this.source = "GUEST";
        claim(contributorName, message);
    }

    public boolean isClaimed() {
        return claimedAt != null;
    }

    public void claim(String contributorName, String message) {
        this.contributorName = contributorName.trim();
        this.message = blankToNull(message);
        this.claimedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getOccasionId() { return occasionId; }
    public String getName() { return name; }
    public String getSource() { return source; }
    public String getContributorName() { return contributorName; }
    public String getMessage() { return message; }
    public LocalDateTime getClaimedAt() { return claimedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
