package app.wishora.dream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.auth.UserRepository;
import app.wishora.common.exception.ApiException;
import app.wishora.dream.DreamRequests.PayoutAccountRequest;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class DreamPayoutServiceTest {
    @Mock
    private DreamPayoutAccountRepository payoutAccountRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserProfileRepository profileRepository;

    @Mock
    private RazorpayGateway razorpayGateway;

    @Test
    void minorCannotSetUpPayouts() {
        UserProfile profile = new UserProfile("owner-1", "Dreamer", "other", 17);
        profile.updateProfile("Dreamer", "other", 17, LocalDate.now().minusYears(17), null, null, null);
        when(profileRepository.findByUserId("owner-1")).thenReturn(Optional.of(profile));
        DreamPayoutService service = new DreamPayoutService(
                payoutAccountRepository, userRepository, profileRepository, razorpayGateway);

        ApiException error = assertThrows(ApiException.class, () -> service.connect("owner-1", request()));

        assertEquals(HttpStatus.FORBIDDEN, error.getStatus());
        assertEquals("PAYOUT_AGE_RESTRICTED", error.getCode());
        verify(razorpayGateway, never()).createLinkedAccount(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    private static PayoutAccountRequest request() {
        return new PayoutAccountRequest("Dreamer Example", "9876543210", "123456789012",
                "HDFC0001234", true);
    }
}
