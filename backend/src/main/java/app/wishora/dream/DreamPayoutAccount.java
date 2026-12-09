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
@Table(name = "\"DreamPayoutAccounts\"")
public class DreamPayoutAccount {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"ownerId\"", nullable = false, unique = true, columnDefinition = "text")
    private String ownerId;

    @Column(name = "\"referenceId\"", nullable = false, unique = true, length = 64)
    private String referenceId;

    @Column(name = "\"razorpayAccountId\"", unique = true, length = 64)
    private String razorpayAccountId;

    @Column(name = "\"status\"", nullable = false, length = 20)
    private String status;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected DreamPayoutAccount() {}

    public DreamPayoutAccount(String ownerId, String referenceId) {
        this.ownerId = ownerId;
        this.referenceId = referenceId;
        this.status = "PENDING";
    }

    public void connect(String razorpayAccountId, boolean active) {
        this.razorpayAccountId = razorpayAccountId;
        this.status = active ? "ACTIVE" : "PENDING";
    }

    public void setActive(boolean active) {
        this.status = active ? "ACTIVE" : "PENDING";
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getOwnerId() { return ownerId; }
    public String getReferenceId() { return referenceId; }
    public String getRazorpayAccountId() { return razorpayAccountId; }
    public String getStatus() { return status; }
}
