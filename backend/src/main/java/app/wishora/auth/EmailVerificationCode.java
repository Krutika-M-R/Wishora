package app.wishora.auth;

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
@Table(name = "\"EmailVerificationCode\"")
public class EmailVerificationCode {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"email\"", nullable = false, unique = true, columnDefinition = "text")
    private String email;

    @Column(name = "\"codeHash\"", nullable = false, columnDefinition = "text")
    private String codeHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "\"intent\"", nullable = false, length = 10)
    private AuthIntent intent;

    @Column(name = "\"expiresAt\"", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "\"attemptCount\"", nullable = false)
    private int attemptCount;

    @Column(name = "\"consumedAt\"")
    private LocalDateTime consumedAt;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "\"signupDisplayName\"", columnDefinition = "text")
    private String signupDisplayName;

    @Column(name = "\"signupGender\"", columnDefinition = "text")
    private String signupGender;

    @Column(name = "\"signupAge\"")
    private Integer signupAge;

    @Column(name = "\"signupPasswordHash\"", columnDefinition = "text")
    private String signupPasswordHash;

    protected EmailVerificationCode() {}

    public EmailVerificationCode(
            String email,
            String codeHash,
            AuthIntent intent,
            LocalDateTime expiresAt,
            SignupDetails signupDetails,
            String passwordHash
    ) {
        this.email = email;
        this.codeHash = codeHash;
        this.intent = intent;
        this.expiresAt = expiresAt;
        replace(codeHash, intent, expiresAt, signupDetails, passwordHash);
    }

    public void replace(
            String codeHash,
            AuthIntent intent,
            LocalDateTime expiresAt,
            SignupDetails signupDetails,
            String passwordHash
    ) {
        this.codeHash = codeHash;
        this.intent = intent;
        this.expiresAt = expiresAt;
        this.attemptCount = 0;
        this.consumedAt = null;
        this.signupDisplayName = signupDetails == null ? null : signupDetails.displayName();
        this.signupGender = signupDetails == null ? null : signupDetails.gender();
        this.signupAge = signupDetails == null ? null : signupDetails.age();
        this.signupPasswordHash = passwordHash;
    }

    public void clearSignupDetails() {
        this.signupDisplayName = null;
        this.signupGender = null;
        this.signupAge = null;
        this.signupPasswordHash = null;
    }

    public void incrementAttempts() {
        this.attemptCount++;
    }

    public void consume(LocalDateTime consumedAt) {
        this.consumedAt = consumedAt;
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

    public String getCodeHash() {
        return codeHash;
    }

    public AuthIntent getIntent() {
        return intent;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public int getAttemptCount() {
        return attemptCount;
    }

    public LocalDateTime getConsumedAt() {
        return consumedAt;
    }

    public String getSignupDisplayName() {
        return signupDisplayName;
    }

    public String getSignupGender() {
        return signupGender;
    }

    public Integer getSignupAge() {
        return signupAge;
    }

    public String getSignupPasswordHash() {
        return signupPasswordHash;
    }

    public record SignupDetails(String displayName, String gender, int age) {}
}
