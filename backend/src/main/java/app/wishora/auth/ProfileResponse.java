package app.wishora.auth;

import java.time.LocalDate;

public record ProfileResponse(
        String profileId,
        String username,
        String email,
        LocalDate dateOfBirth,
        String gender,
        String location,
        String bio,
        String avatarUrl
) {}
