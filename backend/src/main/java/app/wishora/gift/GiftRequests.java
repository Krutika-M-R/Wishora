package app.wishora.gift;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public final class GiftRequests {
    private GiftRequests() {}

    public record SaveGiftRequest(
            @NotBlank @Size(max = 160) String title,
            @NotNull GiftStore store,
            @NotBlank @Size(max = 2048)
            @Pattern(regexp = "(?i)^https://[^\\s]+$", message = "Product URL must use HTTPS")
            String productUrl,
            @DecimalMin(value = "0.00") @Digits(integer = 10, fraction = 2) BigDecimal estimatedPrice
    ) {}

    public record CreateGiftRecordRequest(
            @NotBlank @Email @Size(max = 254) String recipientEmail,
            @NotBlank @Size(max = 160) String giftName,
            @Size(max = 1_000_000) String imageUrl,
            @NotBlank @Size(max = 120) String occasion,
            @NotNull java.time.LocalDate giftDate,
            @Size(max = 500) String message
    ) {}

    public record UpdateGiftRecordStatusRequest(@NotNull GiftRecordStatus status) {}
}
