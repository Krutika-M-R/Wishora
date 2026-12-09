package app.wishora.wishlist;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"Wishlists\"")
public class Wishlist {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"ownerId\"", nullable = false, columnDefinition = "text")
    private String ownerId;

    @Column(name = "\"title\"", nullable = false, length = 100)
    private String title;

    @Column(name = "\"description\"", length = 500)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"visibility\"", nullable = false, length = 10)
    private WishlistVisibility visibility = WishlistVisibility.PRIVATE;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected Wishlist() {}

    public Wishlist(String ownerId, String title, String description, WishlistVisibility visibility) {
        this.ownerId = ownerId;
        update(title, description, visibility);
    }

    public void update(String title, String description, WishlistVisibility visibility) {
        this.title = title;
        this.description = description;
        this.visibility = visibility;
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

    public String getId() {
        return id;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public WishlistVisibility getVisibility() {
        return visibility;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
