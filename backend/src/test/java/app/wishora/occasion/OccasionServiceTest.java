package app.wishora.occasion;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.common.exception.ApiException;
import app.wishora.occasion.OccasionEnums.JoinPermission;
import app.wishora.occasion.OccasionEnums.Visibility;
import app.wishora.occasion.OccasionRequests.CreateRequest;
import app.wishora.occasion.OccasionRequests.GiftClaimRequest;
import app.wishora.wishlist.WishlistRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

@ExtendWith(MockitoExtension.class)
class OccasionServiceTest {
    @Mock
    private OccasionRepository occasionRepository;

    @Mock
    private OccasionGiftRepository occasionGiftRepository;

    @Mock
    private WishlistRepository wishlistRepository;

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Test
    void crossUserOccasionAccessIsNotFound() {
        OccasionService service = new OccasionService(occasionRepository, occasionGiftRepository, wishlistRepository, jdbcTemplate);
        when(occasionRepository.findByIdAndOwnerId("occasion-1", "owner-2"))
                .thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class,
                () -> service.get("owner-2", "occasion-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(occasionRepository).findByIdAndOwnerId("occasion-1", "owner-2");
    }

    @Test
    void unknownInviteCodeIsNotFound() {
        OccasionService service = new OccasionService(occasionRepository, occasionGiftRepository, wishlistRepository, jdbcTemplate);
        when(occasionRepository.findByInviteCode("missing")).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class,
                () -> service.getByInvite("missing"));

        assertEquals("NOT_FOUND", error.getCode());
    }

    @Test
    void flushesOccasionBeforeWritingGiftCategories() {
        OccasionService service = new OccasionService(occasionRepository, occasionGiftRepository, wishlistRepository, jdbcTemplate);
        when(occasionRepository.saveAndFlush(any(Occasion.class))).thenAnswer(invocation -> {
            Occasion occasion = invocation.getArgument(0);
            occasion.beforeInsert();
            return occasion;
        });
        when(jdbcTemplate.queryForList(anyString(), eq(String.class), any())).thenReturn(List.of());

        service.create("owner-1", new CreateRequest(
                "Birthday",
                "My Birthday",
                LocalDate.now().plusDays(30),
                "18:30",
                null,
                false,
                null,
                "wishora://banner/purple-confetti",
                JoinPermission.INVITE_AND_CONNECTIONS,
                false,
                Visibility.PUBLIC,
                List.of("Home"),
                List.of()
        ));

        var order = inOrder(occasionRepository, jdbcTemplate);
        order.verify(occasionRepository).saveAndFlush(any(Occasion.class));
        order.verify(jdbcTemplate).update(
                eq("INSERT INTO \"OccasionGiftCategories\" (\"occasionId\", \"category\") VALUES (?, ?)"),
                any(), eq("Home"));
    }

    @Test
    void guestCanClaimAnAvailableGiftOnlyOnce() {
        OccasionService service = new OccasionService(occasionRepository, occasionGiftRepository, wishlistRepository, jdbcTemplate);
        Occasion occasion = new Occasion(
                "owner-1", "Baby Shower", "Baby Shower", LocalDate.now().plusDays(30),
                null, null, false, null, null, JoinPermission.INVITE_AND_CONNECTIONS,
                false, Visibility.PUBLIC);
        occasion.beforeInsert();
        OccasionGift gift = new OccasionGift(occasion.getId(), "Baby blanket");
        gift.beforeInsert();
        when(occasionRepository.findByInviteCode("invite-1")).thenReturn(Optional.of(occasion));
        when(occasionGiftRepository.findByIdAndOccasionIdForUpdate(gift.getId(), occasion.getId()))
                .thenReturn(Optional.of(gift));
        when(occasionGiftRepository.saveAndFlush(gift)).thenReturn(gift);

        var claim = service.claimGift("invite-1", gift.getId(),
                new GiftClaimRequest("Alex", "Happy wishes!"));

        assertTrue(claim.claimed());
        assertEquals("Alex", claim.contributorName());
        assertEquals("Happy wishes!", claim.message());
        ApiException error = assertThrows(ApiException.class, () -> service.claimGift(
                "invite-1", gift.getId(), new GiftClaimRequest("Taylor", null)));
        assertEquals("GIFT_ALREADY_CLAIMED", error.getCode());
    }
}
