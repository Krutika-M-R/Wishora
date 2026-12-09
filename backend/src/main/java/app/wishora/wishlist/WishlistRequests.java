package app.wishora.wishlist;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public final class WishlistRequests {
    private WishlistRequests() {}

    public record WishlistRequest(
            @NotBlank @Size(max = 100) String title,
            @Size(max = 500) String description,
            @NotNull WishlistVisibility visibility
    ) {}

    public record ItemRequest(
            @NotBlank @Size(max = 160) String name,
            @Size(max = 1000) String description,
            @Size(max = 2048) @Pattern(regexp = "(?i)^(https?://[^\\s]+)?$") String imageUrl,
            @Size(max = 2048) @Pattern(regexp = "(?i)^(https?://[^\\s]+)?$") String productUrl,
            @DecimalMin(value = "0.00") @Digits(integer = 10, fraction = 2) BigDecimal estimatedPrice,
            boolean purchased
    ) {}
}
