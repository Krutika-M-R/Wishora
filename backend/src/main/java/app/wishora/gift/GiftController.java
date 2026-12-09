package app.wishora.gift;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.gift.GiftRequests.SaveGiftRequest;
import app.wishora.gift.GiftRequests.CreateGiftRecordRequest;
import app.wishora.gift.GiftRequests.UpdateGiftRecordStatusRequest;
import app.wishora.gift.GiftRecordService.GiftRecordResponse;
import app.wishora.gift.GiftService.SavedGiftResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/gifts")
public class GiftController {
    private final GiftService giftService;
    private final GiftRecordService giftRecordService;

    public GiftController(GiftService giftService, GiftRecordService giftRecordService) {
        this.giftService = giftService;
        this.giftRecordService = giftRecordService;
    }

    @GetMapping("/search")
    public ApiEnvelope<GiftSearchResponse> search(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false, defaultValue = "") String category,
            @RequestParam(required = false) GiftStore store
    ) {
        return ApiEnvelope.success(giftService.search(q, category, store));
    }

    @GetMapping("/favorites")
    public ApiEnvelope<List<SavedGiftResponse>> listFavorites(@AuthenticationPrincipal String ownerId) {
        return ApiEnvelope.success(giftService.listSaved(ownerId));
    }

    @PostMapping("/favorites")
    public ResponseEntity<ApiEnvelope<SavedGiftResponse>> saveFavorite(
            @AuthenticationPrincipal String ownerId,
            @Valid @RequestBody SaveGiftRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(giftService.save(ownerId, request)));
    }

    @DeleteMapping("/favorites/{giftId}")
    public ResponseEntity<Void> deleteFavorite(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String giftId
    ) {
        giftService.delete(ownerId, giftId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/records/received")
    public ApiEnvelope<List<GiftRecordResponse>> listReceived(@AuthenticationPrincipal String recipientId) {
        return ApiEnvelope.success(giftRecordService.listReceived(recipientId));
    }

    @GetMapping("/records/given")
    public ApiEnvelope<List<GiftRecordResponse>> listGiven(@AuthenticationPrincipal String senderId) {
        return ApiEnvelope.success(giftRecordService.listGiven(senderId));
    }

    @PostMapping("/records")
    public ResponseEntity<ApiEnvelope<GiftRecordResponse>> createGiftRecord(
            @AuthenticationPrincipal String senderId,
            @Valid @RequestBody CreateGiftRecordRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(giftRecordService.create(senderId, request)));
    }

    @PatchMapping("/records/{giftId}/status")
    public ApiEnvelope<GiftRecordResponse> updateGiftStatus(
            @AuthenticationPrincipal String senderId,
            @PathVariable String giftId,
            @Valid @RequestBody UpdateGiftRecordStatusRequest request
    ) {
        return ApiEnvelope.success(giftRecordService.updateStatus(senderId, giftId, request));
    }

    @PostMapping("/records/{giftId}/confirm")
    public ApiEnvelope<GiftRecordResponse> confirmGiftReceipt(
            @AuthenticationPrincipal String recipientId,
            @PathVariable String giftId
    ) {
        return ApiEnvelope.success(giftRecordService.confirmReceipt(recipientId, giftId));
    }
}
