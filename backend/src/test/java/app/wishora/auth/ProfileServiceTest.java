package app.wishora.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.auth.ProfileRequests.UpdateProfileRequest;
import app.wishora.common.exception.ApiException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private UserProfileRepository profileRepository;

    @Test
    void updateSavesProfileFieldsAndKeepsAccountEmail() {
        User user = new User("person@example.com");
        user.beforeInsert();
        LocalDate dateOfBirth = LocalDate.now(ZoneOffset.UTC).minusYears(30);
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(profileRepository.findByUserId(user.getId())).thenReturn(Optional.empty());
        when(profileRepository.save(any(UserProfile.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ProfileService service = new ProfileService(userRepository, profileRepository);

        ProfileResponse response = service.update(user.getId(), new UpdateProfileRequest(
                "Taylor",
                dateOfBirth,
                "Non-binary",
                "Toronto",
                "Gift enthusiast",
                "data:image/jpeg;base64,aGVsbG8="
        ));

        assertEquals("Taylor", response.username());
        assertEquals("person@example.com", response.email());
        assertEquals(dateOfBirth, response.dateOfBirth());
        assertEquals("Non-binary", response.gender());
        assertEquals("Toronto", response.location());
        assertEquals("Gift enthusiast", response.bio());
        assertEquals("data:image/jpeg;base64,aGVsbG8=", response.avatarUrl());
        ArgumentCaptor<UserProfile> profileCaptor = ArgumentCaptor.forClass(UserProfile.class);
        verify(profileRepository).save(profileCaptor.capture());
        assertEquals("Taylor", profileCaptor.getValue().getDisplayName());
    }

    @Test
    void updateRejectsDatesThatDoNotMeetMinimumAge() {
        User user = new User("person@example.com");
        user.beforeInsert();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        ProfileService service = new ProfileService(userRepository, profileRepository);

        ApiException error = assertThrows(ApiException.class, () -> service.update(
                user.getId(),
                new UpdateProfileRequest(
                        "Taylor", LocalDate.now(ZoneOffset.UTC).minusYears(11), "Woman", "Toronto", null, null)
        ));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
        verify(profileRepository, never()).save(any(UserProfile.class));
    }

    @Test
    void updateDoesNotAllowAnotherUserIdToModifyProfile() {
        when(userRepository.findById("other-user")).thenReturn(Optional.empty());
        ProfileService service = new ProfileService(userRepository, profileRepository);

        ApiException error = assertThrows(ApiException.class, () -> service.update(
                "other-user",
                new UpdateProfileRequest(
                        "Taylor", LocalDate.now(ZoneOffset.UTC).minusYears(30), "Woman", "Toronto", null, null)
        ));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(profileRepository, never()).save(any(UserProfile.class));
    }

    @Test
    void upiIdIsWrittenToTheUserRecordAndReturnedOnFetch() {
        User user = new User("person@example.com");
        user.beforeInsert();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ProfileService service = new ProfileService(userRepository, profileRepository);

        UpiIdResponse saved = service.updateUpiId(
                user.getId(), new ProfileRequests.UpdateUpiIdRequest("name@upi"));

        assertEquals("name@upi", saved.upiId());
        assertEquals("name@upi", service.getUpiId(user.getId()).upiId());
        verify(userRepository).save(user);
    }
}
