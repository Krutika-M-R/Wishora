package app.wishora.occasion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"Occasions\"")
public class Occasion {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"ownerId\"", nullable = false, columnDefinition = "text")
    private String ownerId;

    @Column(name = "\"occasionType\"", nullable = false, length = 30)
    private String occasionType;

    @Column(name = "\"title\"", nullable = false, length = 120)
    private String title;

    @Column(name = "\"occasionDate\"", nullable = false)
    private LocalDate occasionDate;

    @Column(name = "\"occasionTime\"", length = 10)
    private String occasionTime;

    @Column(name = "\"venue\"", length = 300)
    private String venue;

    @Column(name = "\"onlineEvent\"", nullable = false)
    private boolean onlineEvent;

    @Column(name = "\"personalMessage\"", length = 1000)
    private String personalMessage;

    @Column(name = "\"bannerUrl\"", columnDefinition = "TEXT")
    private String bannerUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"joinPermission\"", nullable = false, length = 30)
    private OccasionEnums.JoinPermission joinPermission;

    @Column(name = "\"approvalRequired\"", nullable = false)
    private boolean approvalRequired;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"visibility\"", nullable = false, length = 20)
    private OccasionEnums.Visibility visibility;

    @Column(name = "\"inviteCode\"", nullable = false, unique = true, length = 32)
    private String inviteCode;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected Occasion() {}

    public Occasion(String ownerId, String occasionType, String title, LocalDate occasionDate,
                    String occasionTime, String venue, boolean onlineEvent, String personalMessage,
                    String bannerUrl, OccasionEnums.JoinPermission joinPermission,
                    boolean approvalRequired, OccasionEnums.Visibility visibility) {
        this.ownerId = ownerId;
        this.occasionType = occasionType;
        this.title = title;
        this.occasionDate = occasionDate;
        this.occasionTime = occasionTime;
        this.venue = venue;
        this.onlineEvent = onlineEvent;
        this.personalMessage = personalMessage;
        this.bannerUrl = bannerUrl;
        this.joinPermission = joinPermission;
        this.approvalRequired = approvalRequired;
        this.visibility = visibility;
    }

    public void update(OccasionRequests.CreateRequest request) {
        this.occasionType = request.occasionType().trim();
        this.title = request.title().trim();
        this.occasionDate = request.occasionDate();
        this.occasionTime = request.occasionTime();
        this.venue = request.venue();
        this.onlineEvent = request.onlineEvent();
        this.personalMessage = request.personalMessage();
        this.bannerUrl = request.bannerUrl();
        this.joinPermission = request.joinPermission();
        this.approvalRequired = request.approvalRequired();
        this.visibility = request.visibility();
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (inviteCode == null) inviteCode = UUID.randomUUID().toString().replace("-", "");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getOwnerId() { return ownerId; }
    public String getOccasionType() { return occasionType; }
    public String getTitle() { return title; }
    public LocalDate getOccasionDate() { return occasionDate; }
    public String getOccasionTime() { return occasionTime; }
    public String getVenue() { return venue; }
    public boolean isOnlineEvent() { return onlineEvent; }
    public String getPersonalMessage() { return personalMessage; }
    public String getBannerUrl() { return bannerUrl; }
    public OccasionEnums.JoinPermission getJoinPermission() { return joinPermission; }
    public boolean isApprovalRequired() { return approvalRequired; }
    public OccasionEnums.Visibility getVisibility() { return visibility; }
    public String getInviteCode() { return inviteCode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
