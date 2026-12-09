package app.wishora.auth;

import app.wishora.common.exception.ApiException;
import app.wishora.auth.ProfileRequests.UpdateProfileRequest;
import app.wishora.auth.ProfileRequests.UpdateUpiIdRequest;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;

    public ProfileService(UserRepository userRepository, UserProfileRepository profileRepository) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
    }

    @Transactional(readOnly = true)
    public ProfileResponse get(String userId) {
        User user = findUser(userId);
        UserProfile profile = profileRepository.findByUserId(userId).orElse(null);
        return toResponse(user, profile);
    }

    @Transactional(readOnly = true)
    public ProfileResponse getPublic(String userId) {
        User user = findUser(userId);
        UserProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Profile was not found."));
        return toResponse(user, profile);
    }

    @Transactional
    public ProfileResponse update(String userId, UpdateProfileRequest request) {
        User user = findUser(userId);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        int age = Period.between(request.dateOfBirth(), today).getYears();
        if (age < 12 || age > 120) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Date of birth must correspond to an age between 12 and 120.");
        }

        UserProfile profile = profileRepository.findByUserId(userId)
                .orElseGet(() -> new UserProfile(userId, request.username().trim(),
                        request.gender().trim(), age));
        profile.updateProfile(
                request.username().trim(),
                request.gender().trim(),
                age,
                request.dateOfBirth(),
                normalize(request.location()),
                normalize(request.bio()),
                request.avatarUrl()
        );
        profileRepository.save(profile);
        return toResponse(user, profile);
    }

    @Transactional(readOnly = true)
    public UpiIdResponse getUpiId(String userId) {
        return new UpiIdResponse(findUser(userId).getUpiId());
    }

    @Transactional
    public UpiIdResponse updateUpiId(String userId, UpdateUpiIdRequest request) {
        User user = findUser(userId);
        user.setUpiId(request == null ? null : request.upiId().trim());
        userRepository.save(user);
        return new UpiIdResponse(user.getUpiId());
    }

    private User findUser(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Account was not found."));
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private static ProfileResponse toResponse(User user, UserProfile profile) {
        return new ProfileResponse(
                user.getId(),
                profile == null ? "" : profile.getDisplayName(),
                user.getEmail(),
                profile == null ? null : profile.getDateOfBirth(),
                profile == null ? null : profile.getGender(),
                profile == null ? null : profile.getLocation(),
                profile == null ? null : profile.getBio(),
                profile == null ? null : profile.getAvatarUrl()
        );
    }
}
