package app.wishora.dream;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.dream.DreamRequests.DreamRequest;
import app.wishora.dream.DreamRequests.ContributionDecisionRequest;
import app.wishora.dream.DreamRequests.EditContributionRequest;
import app.wishora.dream.DreamRequests.ManualContributionRequest;
import app.wishora.dream.DreamRequests.OfflineContributionRequest;
import app.wishora.dream.DreamResponses.DreamDetail;
import app.wishora.dream.DreamResponses.DreamSummary;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dreams")
public class DreamController {
    private final DreamService dreamService;

    public DreamController(DreamService dreamService) {
        this.dreamService = dreamService;
    }

    @GetMapping
    public ApiEnvelope<List<DreamSummary>> list(@AuthenticationPrincipal String ownerId) {
        return ApiEnvelope.success(dreamService.list(ownerId));
    }

    @PostMapping
    public ResponseEntity<ApiEnvelope<DreamDetail>> create(
            @AuthenticationPrincipal String ownerId,
            @Valid @RequestBody DreamRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiEnvelope.success(dreamService.create(ownerId, request)));
    }

    @GetMapping("/{dreamId}")
    public ApiEnvelope<DreamDetail> getOwned(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId
    ) {
        return ApiEnvelope.success(dreamService.getOwned(ownerId, dreamId));
    }

    @PutMapping("/{dreamId}")
    public ApiEnvelope<DreamDetail> update(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @Valid @RequestBody DreamRequest request
    ) {
        return ApiEnvelope.success(dreamService.update(ownerId, dreamId, request));
    }

    @DeleteMapping("/{dreamId}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId
    ) {
        dreamService.delete(ownerId, dreamId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/shared/{shareCode}")
    public ApiEnvelope<DreamDetail> getShared(
            @PathVariable String shareCode,
            @AuthenticationPrincipal String viewerId
    ) {
        return ApiEnvelope.success(dreamService.getShared(shareCode, viewerId));
    }

    @PostMapping("/shared/{shareCode}/contributions")
    public ResponseEntity<ApiEnvelope<DreamDetail>> addManualContribution(
            @PathVariable String shareCode,
            @AuthenticationPrincipal String viewerId,
            @Valid @RequestBody ManualContributionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.success(
                dreamService.addManualContribution(shareCode, viewerId, request)));
    }

    @PostMapping("/{dreamId}/contributions/offline")
    public ResponseEntity<ApiEnvelope<DreamDetail>> addOfflineContribution(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @Valid @RequestBody OfflineContributionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.success(
                dreamService.addOfflineContribution(ownerId, dreamId, request)));
    }

    @PatchMapping("/{dreamId}/contributions/{contributionId}")
    public ApiEnvelope<DreamDetail> decideContribution(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @PathVariable String contributionId,
            @Valid @RequestBody ContributionDecisionRequest request
    ) {
        return ApiEnvelope.success(dreamService.decideContribution(
                ownerId, dreamId, contributionId, request));
    }

    @PutMapping("/{dreamId}/contributions/{contributionId}")
    public ApiEnvelope<DreamDetail> editContribution(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @PathVariable String contributionId,
            @Valid @RequestBody EditContributionRequest request
    ) {
        return ApiEnvelope.success(dreamService.editContribution(
                ownerId, dreamId, contributionId, request));
    }

    @PostMapping("/{dreamId}/milestones/{percentage}/celebrate")
    public ResponseEntity<Void> celebrateMilestone(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @PathVariable int percentage
    ) {
        dreamService.celebrateMilestone(ownerId, dreamId, percentage);
        return ResponseEntity.noContent().build();
    }

}
