package app.wishora.dream;

import app.wishora.common.api.ApiEnvelope;
import app.wishora.dream.DreamRequests.PersonalSavingsRequest;
import app.wishora.dream.DreamResponses.DreamDetail;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dreams")
public class DreamPaymentController {
    private final DreamPaymentService paymentService;

    public DreamPaymentController(DreamPaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/{dreamId}/personal-savings")
    public ApiEnvelope<DreamDetail> addPersonalSavings(
            @AuthenticationPrincipal String ownerId,
            @PathVariable String dreamId,
            @Valid @RequestBody PersonalSavingsRequest request
    ) {
        return ApiEnvelope.success(paymentService.addPersonalSavings(ownerId, dreamId, request));
    }
}
