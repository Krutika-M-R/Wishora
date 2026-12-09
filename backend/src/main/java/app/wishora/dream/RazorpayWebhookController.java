package app.wishora.dream;

import org.springframework.http.HttpStatus;
public class RazorpayWebhookController {
    private final DreamPaymentService paymentService;

    public RazorpayWebhookController(DreamPaymentService paymentService) {
        this.paymentService = paymentService;
    }

}
