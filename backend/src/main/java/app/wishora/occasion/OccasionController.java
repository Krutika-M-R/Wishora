package app.wishora.occasion;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.occasion.OccasionRequests.CreateRequest;
import app.wishora.occasion.OccasionRequests.GiftClaimRequest;
import app.wishora.occasion.OccasionRequests.GiftIdeaRequest;
import app.wishora.occasion.OccasionRequests.GuestGiftRequest;
import app.wishora.occasion.OccasionResponses.OccasionDetail;
import app.wishora.occasion.OccasionResponses.OccasionGiftItem;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/occasions")
public class OccasionController {
    private final OccasionService occasionService;

    public OccasionController(OccasionService occasionService) {
        this.occasionService = occasionService;
    }

    @GetMapping
    public ApiEnvelope<List<OccasionDetail>> list(@AuthenticationPrincipal String ownerId) {
        return ApiEnvelope.success(occasionService.list(ownerId));
    }

    @PostMapping
    public ResponseEntity<ApiEnvelope<OccasionDetail>> create(
            @AuthenticationPrincipal String ownerId,
            @Valid @RequestBody CreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(occasionService.create(ownerId, request)));
    }

    @GetMapping("/{occasionId}")
    public ApiEnvelope<OccasionDetail> get(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String occasionId
    ) {
        return ApiEnvelope.success(occasionService.get(ownerId, occasionId));
    }

    @PutMapping("/{occasionId}")
    public ApiEnvelope<OccasionDetail> update(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String occasionId,
            @Valid @RequestBody CreateRequest request
    ) {
        return ApiEnvelope.success(occasionService.update(ownerId, occasionId, request));
    }

    @DeleteMapping("/{occasionId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String occasionId
    ) {
        occasionService.delete(ownerId, occasionId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/invite/{inviteCode}")
    public ApiEnvelope<OccasionDetail> invite(@PathVariable String inviteCode) {
        return ApiEnvelope.success(occasionService.getByInvite(inviteCode));
    }

    @PostMapping("/{occasionId}/gifts")
    public ResponseEntity<ApiEnvelope<OccasionGiftItem>> addGiftIdea(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String occasionId,
            @Valid @RequestBody GiftIdeaRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.success(
                occasionService.addGiftIdea(ownerId, occasionId, request)));
    }

    @DeleteMapping("/{occasionId}/gifts/{giftId}")
    public ResponseEntity<Void> deleteGiftIdea(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String occasionId,
            @PathVariable String giftId
    ) {
        occasionService.deleteGiftIdea(ownerId, occasionId, giftId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invite/{inviteCode}/gifts/{giftId}/claim")
    public ApiEnvelope<OccasionGiftItem> claimGift(
            @PathVariable String inviteCode,
            @PathVariable String giftId,
            @Valid @RequestBody GiftClaimRequest request
    ) {
        return ApiEnvelope.success(occasionService.claimGift(inviteCode, giftId, request));
    }

    @PostMapping("/invite/{inviteCode}/gifts/custom")
    public ResponseEntity<ApiEnvelope<OccasionGiftItem>> addGuestGift(
            @PathVariable String inviteCode,
            @Valid @RequestBody GuestGiftRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.success(
                occasionService.addGuestGift(inviteCode, request)));
    }
}
