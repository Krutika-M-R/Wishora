package app.wishora.gift;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"SavedGifts\"")
public class SavedGift {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"ownerId\"", nullable = false, columnDefinition = "text")
    private String ownerId;

    @Column(name = "\"title\"", nullable = false, length = 160)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"store\"", nullable = false, length = 20)
    private GiftStore store;

    @Column(name = "\"productUrl\"", nullable = false, length = 2048)
    private String productUrl;

    @Column(name = "\"estimatedPrice\"", precision = 12, scale = 2)
    private BigDecimal estimatedPrice;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected SavedGift() {}

    public SavedGift(String ownerId, String title, GiftStore store, String productUrl, BigDecimal estimatedPrice) {
        this.ownerId = ownerId;
        this.title = title;
        this.store = store;
        this.productUrl = productUrl;
        this.estimatedPrice = estimatedPrice;
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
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
    public String getTitle() { return title; }
    public GiftStore getStore() { return store; }
    public String getProductUrl() { return productUrl; }
    public BigDecimal getEstimatedPrice() { return estimatedPrice; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
