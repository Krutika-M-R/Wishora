package app.wishora.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public final class ProfileRequests {
    private ProfileRequests() {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 80) String username,
            @NotNull @Past LocalDate dateOfBirth,
            @NotBlank @Size(max = 100)
                    @Pattern(regexp = "(?i)woman|man|non-binary|prefer not to say|self-describe: .+")
                    String gender,
            @NotBlank @Size(max = 120) String location,
            @Size(max = 500) String bio,
            @Size(max = 1_000_000)
                    @Pattern(regexp = "(?i)^data:image/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$")
                    String avatarUrl
    ) {}

    public record UpdateUpiIdRequest(
            @NotBlank
            @Size(max = 255)
            @Pattern(regexp = "^[A-Za-z0-9._-]{2,100}@[A-Za-z][A-Za-z0-9]{1,30}$")
            String upiId
    ) {}
}
