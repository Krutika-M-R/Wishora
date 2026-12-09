package app.wishora.dream;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"Dreams\"")
public class Dream {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"ownerId\"", nullable = false, columnDefinition = "text")
    private String ownerId;

    @Column(name = "\"title\"", nullable = false, length = 120)
    private String title;

    @Column(name = "\"description\"", length = 1000)
    private String description;

    @Column(name = "\"imageUrl\"", columnDefinition = "text")
    private String imageUrl;

    @Column(name = "\"targetBudget\"", nullable = false, precision = 12, scale = 2)
    private BigDecimal targetBudget;

    @Column(name = "\"targetDate\"")
    private LocalDate targetDate;

    @Column(name = "\"publiclyVisible\"", nullable = false)
    private boolean publiclyVisible = true;

    @Column(name = "\"showContributorNames\"", nullable = false)
    private boolean showContributorNames = true;

    @Column(name = "\"showContributionAmounts\"", nullable = false)
    private boolean showContributionAmounts = true;

    @Column(name = "\"allowAnonymousContributions\"", nullable = false)
    private boolean allowAnonymousContributions = true;

    @Column(name = "\"showSupporterMessages\"", nullable = false)
    private boolean showSupporterMessages = true;

    @Column(name = "\"shareCode\"", nullable = false, unique = true, length = 32)
    private String shareCode;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected Dream() {}

    public Dream(String ownerId, String title, String description, String imageUrl, BigDecimal targetBudget) {
        this.ownerId = ownerId;
        update(title, description, imageUrl, targetBudget, null, null, null, null, null, null);
    }

    public void update(
            String title,
            String description,
            String imageUrl,
            BigDecimal targetBudget,
            LocalDate targetDate,
            Boolean publiclyVisible,
            Boolean showContributorNames,
            Boolean showContributionAmounts,
            Boolean allowAnonymousContributions,
            Boolean showSupporterMessages
    ) {
        this.title = title.trim();
        this.description = normalize(description);
        this.imageUrl = normalize(imageUrl);
        this.targetBudget = targetBudget;
        this.targetDate = targetDate;
        if (publiclyVisible != null) this.publiclyVisible = publiclyVisible;
        if (showContributorNames != null) this.showContributorNames = showContributorNames;
        if (showContributionAmounts != null) this.showContributionAmounts = showContributionAmounts;
        if (allowAnonymousContributions != null) this.allowAnonymousContributions = allowAnonymousContributions;
        if (showSupporterMessages != null) this.showSupporterMessages = showSupporterMessages;
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (shareCode == null) shareCode = UUID.randomUUID().toString().replace("-", "");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    private static String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public String getId() { return id; }
    public String getOwnerId() { return ownerId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getImageUrl() { return imageUrl; }
    public BigDecimal getTargetBudget() { return targetBudget; }
    public LocalDate getTargetDate() { return targetDate; }
    public boolean isPubliclyVisible() { return publiclyVisible; }
    public boolean isShowContributorNames() { return showContributorNames; }
    public boolean isShowContributionAmounts() { return showContributionAmounts; }
    public boolean isAllowAnonymousContributions() { return allowAnonymousContributions; }
    public boolean isShowSupporterMessages() { return showSupporterMessages; }
    public String getShareCode() { return shareCode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
