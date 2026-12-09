package app.wishora.wishlist;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"WishlistItems\"")
public class WishlistItem {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"wishlistId\"", nullable = false, columnDefinition = "text")
    private String wishlistId;

    @Column(name = "\"name\"", nullable = false, length = 160)
    private String name;

    @Column(name = "\"description\"", length = 1000)
    private String description;

    @Column(name = "\"imageUrl\"", length = 2048)
    private String imageUrl;

    @Column(name = "\"productUrl\"", length = 2048)
    private String productUrl;

    @Column(name = "\"estimatedPrice\"", precision = 12, scale = 2)
    private BigDecimal estimatedPrice;

    @Column(name = "\"purchased\"", nullable = false)
    private boolean purchased;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected WishlistItem() {}

    public WishlistItem(String wishlistId, WishlistRequests.ItemRequest request) {
        this.wishlistId = wishlistId;
        update(request);
    }

    public void update(WishlistRequests.ItemRequest request) {
        this.name = request.name().trim();
        this.description = blankToNull(request.description());
        this.imageUrl = blankToNull(request.imageUrl());
        this.productUrl = blankToNull(request.productUrl());
        this.estimatedPrice = request.estimatedPrice();
        this.purchased = request.purchased();
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) {
            id = UUID.randomUUID().toString();
        }
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void beforeUpdate() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public String getId() {
        return id;
    }

    public String getWishlistId() {
        return wishlistId;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getProductUrl() {
        return productUrl;
    }

    public BigDecimal getEstimatedPrice() {
        return estimatedPrice;
    }

    public boolean isPurchased() {
        return purchased;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
