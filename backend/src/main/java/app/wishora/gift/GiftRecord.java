package app.wishora.gift;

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
@Table(name = "\"GiftRecords\"")
public class GiftRecord {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"senderId\"", nullable = false, columnDefinition = "text")
    private String senderId;

    @Column(name = "\"recipientId\"", nullable = false, columnDefinition = "text")
    private String recipientId;

    @Column(name = "\"giftName\"", nullable = false, length = 160)
    private String giftName;

    @Column(name = "\"imageUrl\"", columnDefinition = "text")
    private String imageUrl;

    @Column(name = "\"occasion\"", nullable = false, length = 120)
    private String occasion;

    @Column(name = "\"giftDate\"", nullable = false)
    private LocalDate giftDate;

    @Column(name = "\"message\"", length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"status\"", nullable = false, length = 20)
    private GiftRecordStatus status = GiftRecordStatus.PLANNED;

    @Column(name = "\"receiptConfirmed\"", nullable = false)
    private boolean receiptConfirmed;

    @Column(name = "\"receiptConfirmedAt\"")
    private LocalDateTime receiptConfirmedAt;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected GiftRecord() {}

    public GiftRecord(
            String senderId,
            String recipientId,
            String giftName,
            String imageUrl,
            String occasion,
            LocalDate giftDate,
            String message
    ) {
        this.senderId = senderId;
        this.recipientId = recipientId;
        this.giftName = giftName;
        this.imageUrl = imageUrl;
        this.occasion = occasion;
        this.giftDate = giftDate;
        this.message = message;
        this.status = GiftRecordStatus.PLANNED;
    }

    public void updateStatus(GiftRecordStatus status) {
        this.status = status;
    }

    public void confirmReceipt() {
        if (!receiptConfirmed) {
            receiptConfirmed = true;
            receiptConfirmedAt = LocalDateTime.now(ZoneOffset.UTC);
        }
        status = GiftRecordStatus.DELIVERED;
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
    public String getSenderId() { return senderId; }
    public String getRecipientId() { return recipientId; }
    public String getGiftName() { return giftName; }
    public String getImageUrl() { return imageUrl; }
    public String getOccasion() { return occasion; }
    public LocalDate getGiftDate() { return giftDate; }
    public String getMessage() { return message; }
    public GiftRecordStatus getStatus() { return status; }
    public boolean isReceiptConfirmed() { return receiptConfirmed; }
    public LocalDateTime getReceiptConfirmedAt() { return receiptConfirmedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
