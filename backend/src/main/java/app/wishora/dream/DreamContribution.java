package app.wishora.dream;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"DreamContributions\"")
public class DreamContribution {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"dreamId\"", nullable = false, columnDefinition = "text")
    private String dreamId;

    @Column(name = "\"contributorName\"", nullable = false, length = 80)
    private String contributorName;

    @Column(name = "\"contributorUserId\"", columnDefinition = "text")
    private String contributorUserId;

    @Column(name = "\"amount\"", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "\"message\"", length = 300)
    private String message;

    @Column(name = "\"anonymous\"", nullable = false)
    private boolean anonymous;

    @Column(name = "\"paymentStatus\"", nullable = false, length = 20)
    private String paymentStatus = "PLEDGED";

    @Column(name = "\"contributionSource\"", nullable = false, length = 20)
    private String contributionSource = "UPI";

    @Column(name = "\"transactionReference\"", length = 80)
    private String transactionReference;

    @Column(name = "\"razorpayOrderId\"", unique = true, length = 40)
    private String razorpayOrderId;

    @Column(name = "\"razorpayPaymentId\"", unique = true, length = 40)
    private String razorpayPaymentId;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected DreamContribution() {}

    public DreamContribution(String dreamId, String contributorName, BigDecimal amount, String message) {
        this.dreamId = dreamId;
        this.contributorName = contributorName.trim();
        this.amount = amount;
        this.message = message == null || message.isBlank() ? null : message.trim();
    }

    public DreamContribution(
            String dreamId,
            String contributorName,
            BigDecimal amount,
            String message,
            String paymentStatus,
            String razorpayOrderId
    ) {
        this(dreamId, contributorName, amount, message);
        this.paymentStatus = paymentStatus;
        this.razorpayOrderId = razorpayOrderId;
    }

    public DreamContribution(
            String dreamId,
            String contributorName,
            BigDecimal amount,
            String message,
            String paymentStatus,
            String contributionSource,
            String transactionReference
    ) {
        this(dreamId, contributorName, amount, message);
        this.paymentStatus = paymentStatus;
        this.contributionSource = contributionSource;
        this.transactionReference = transactionReference == null || transactionReference.isBlank()
                ? null : transactionReference.trim();
    }

    public DreamContribution(
            String dreamId,
            String contributorName,
            BigDecimal amount,
            String message,
            String paymentStatus,
            String contributionSource,
            String transactionReference,
            String contributorUserId
    ) {
        this(dreamId, contributorName, amount, message, paymentStatus, contributionSource, transactionReference);
        this.contributorUserId = contributorUserId;
    }

    public void markPaid(String razorpayPaymentId) {
        this.paymentStatus = "PAID";
        this.razorpayPaymentId = razorpayPaymentId;
    }

    public void setRazorpayOrderId(String razorpayOrderId) {
        this.razorpayOrderId = razorpayOrderId;
    }

    public void markFailed() {
        if (!"PAID".equals(this.paymentStatus)) this.paymentStatus = "FAILED";
    }

    public void confirm() {
        this.paymentStatus = "CONFIRMED";
    }

    public void reject() {
        this.paymentStatus = "REJECTED";
    }

    public void updateDetails(
            String contributorName,
            BigDecimal amount,
            String message,
            String transactionReference
    ) {
        this.contributorName = contributorName.trim();
        this.amount = amount;
        this.message = message == null || message.isBlank() ? null : message.trim();
        this.transactionReference = transactionReference == null || transactionReference.isBlank()
                ? null : transactionReference.trim();
    }

    public void setAnonymous(boolean anonymous) {
        this.anonymous = anonymous;
    }

    @PrePersist
    void beforeInsert() {
        if (id == null) id = UUID.randomUUID().toString();
        if (createdAt == null) createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getDreamId() { return dreamId; }
    public String getContributorName() { return contributorName; }
    public String getContributorUserId() { return contributorUserId; }
    public BigDecimal getAmount() { return amount; }
    public String getMessage() { return message; }
    public boolean isAnonymous() { return anonymous; }
    public String getPaymentStatus() { return paymentStatus; }
    public String getContributionSource() { return contributionSource; }
    public String getTransactionReference() { return transactionReference; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
