package app.wishora.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "\"UserProfile\"")
public class UserProfile {
    @Id
    @Column(name = "\"id\"", nullable = false, columnDefinition = "text")
    private String id;

    @Column(name = "\"userId\"", nullable = false, unique = true, columnDefinition = "text")
    private String userId;

    @Column(name = "\"displayName\"", nullable = false, columnDefinition = "text")
    private String displayName;

    @Column(name = "\"avatarUrl\"", columnDefinition = "text")
    private String avatarUrl;

    @Column(name = "\"gender\"", columnDefinition = "text")
    private String gender;

    @Column(name = "\"age\"")
    private Integer age;

    @Column(name = "\"dateOfBirth\"")
    private LocalDate dateOfBirth;

    @Column(name = "\"location\"", length = 120)
    private String location;

    @Column(name = "\"bio\"", length = 500)
    private String bio;

    @Column(name = "\"createdAt\"", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "\"updatedAt\"", nullable = false)
    private LocalDateTime updatedAt;

    protected UserProfile() {}

    public UserProfile(String userId, String displayName, String gender, int age) {
        this.userId = userId;
        this.displayName = displayName;
        this.gender = gender;
        this.age = age;
    }

    public void update(String displayName, String gender, int age) {
        this.displayName = displayName;
        this.gender = gender;
        this.age = age;
    }

    public void updateProfile(
            String displayName,
            String gender,
            int age,
            LocalDate dateOfBirth,
            String location,
            String bio,
            String avatarUrl
    ) {
        this.displayName = displayName;
        this.gender = gender;
        this.age = age;
        this.dateOfBirth = dateOfBirth;
        this.location = location;
        this.bio = bio;
        this.avatarUrl = avatarUrl;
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

    public String getUserId() {
        return userId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getGender() {
        return gender;
    }

    public Integer getAge() {
        return age;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public String getLocation() {
        return location;
    }

    public String getBio() {
        return bio;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }
}
