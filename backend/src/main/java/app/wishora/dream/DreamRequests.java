package app.wishora.dream;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import jakarta.validation.constraints.FutureOrPresent;

public final class DreamRequests {
    private DreamRequests() {}

    public record DreamRequest(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 1000) String description,
            @Size(max = 1_000_000) String imageUrl,
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2)
                    BigDecimal targetBudget,
            @FutureOrPresent LocalDate targetDate,
            Boolean publiclyVisible,
            Boolean showContributorNames,
            Boolean showContributionAmounts,
            Boolean allowAnonymousContributions,
            Boolean showSupporterMessages
    ) {}

    public record ContributionRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @NotNull @DecimalMin(value = "1.00") @DecimalMax(value = "100000.00")
                    @Digits(integer = 8, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message
    ) {}

    public record ManualContributionRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @NotNull @DecimalMin(value = "1.00") @DecimalMax(value = "100000.00")
                    @Digits(integer = 8, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message,
            @NotBlank @Size(min = 6, max = 80) @Pattern(regexp = "^[A-Za-z0-9/-]{6,80}$")
                    String transactionReference,
            Boolean anonymous
    ) {}

    public record OfflineContributionRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @NotNull @DecimalMin(value = "1.00") @DecimalMax(value = "100000.00")
                    @Digits(integer = 8, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message,
            @Size(max = 80) @Pattern(regexp = "^$|^[A-Za-z0-9/-]{6,80}$")
                    String transactionReference
    ) {}

    public record EditContributionRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @NotNull @DecimalMin(value = "1.00") @DecimalMax(value = "100000.00")
                    @Digits(integer = 8, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message,
            @Size(max = 80) @Pattern(regexp = "^$|^[A-Za-z0-9/-]{6,80}$")
                    String transactionReference
    ) {}

    public record ContributionDecisionRequest(
            @NotBlank @Pattern(regexp = "CONFIRMED|REJECTED") String status
    ) {}

    public record PayoutAccountRequest(
            @NotBlank @Size(min = 4, max = 200) String legalName,
            @NotBlank @Pattern(regexp = "^\\+?[0-9]{8,15}$") String phone,
            @NotBlank @Pattern(regexp = "^[0-9]{9,18}$") String accountNumber,
            @NotBlank @Pattern(regexp = "^[A-Za-z]{4}0[A-Za-z0-9]{6}$") String ifsc,
            @AssertTrue boolean termsAccepted
    ) {}

    public record PaymentOrderRequest(
            @NotBlank @Size(max = 80) String contributorName,
            @NotNull @DecimalMin(value = "1.00") @DecimalMax(value = "100000.00")
                    @Digits(integer = 8, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message
    ) {}

    public record PaymentVerificationRequest(
            @NotBlank @Size(max = 40) String razorpayOrderId,
            @NotBlank @Size(max = 40) String razorpayPaymentId,
            @NotBlank @Size(max = 128) String razorpaySignature
    ) {}

    public record PersonalSavingsRequest(
            @NotNull @DecimalMin(value = "0.01") @Digits(integer = 10, fraction = 2)
                    BigDecimal amount,
            @Size(max = 300) String message
    ) {}
}
