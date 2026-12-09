package app.wishora.auth;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.auth.ProfileRequests.UpdateProfileRequest;
import app.wishora.auth.ProfileRequests.UpdateUpiIdRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;

@RestController
@RequestMapping("/api/v1/profile")
public class ProfileController {
    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ApiEnvelope<ProfileResponse> get(@AuthenticationPrincipal String userId) {
        return ApiEnvelope.success(profileService.get(userId));
    }

    @GetMapping("/public/{profileId}")
    public ApiEnvelope<ProfileResponse> getPublic(@PathVariable String profileId) {
        return ApiEnvelope.success(profileService.getPublic(profileId));
    }

    @PutMapping
    public ApiEnvelope<ProfileResponse> update(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ApiEnvelope.success(profileService.update(userId, request));
    }

    @GetMapping("/upi-id")
    public ApiEnvelope<UpiIdResponse> getUpiId(@AuthenticationPrincipal String userId) {
        return ApiEnvelope.success(profileService.getUpiId(userId));
    }

    @PutMapping("/upi-id")
    public ApiEnvelope<UpiIdResponse> updateUpiId(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody UpdateUpiIdRequest request
    ) {
        return ApiEnvelope.success(profileService.updateUpiId(userId, request));
    }

    @DeleteMapping("/upi-id")
    public ApiEnvelope<UpiIdResponse> deleteUpiId(@AuthenticationPrincipal String userId) {
        return ApiEnvelope.success(profileService.updateUpiId(userId, null));
    }
}
