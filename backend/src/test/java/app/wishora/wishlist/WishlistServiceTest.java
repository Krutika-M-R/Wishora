package app.wishora.wishlist;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.common.exception.ApiException;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class WishlistServiceTest {
    @Mock
    private WishlistRepository wishlistRepository;

    @Mock
    private WishlistItemRepository itemRepository;

    @Test
    void usersCannotReadOrManageAnotherUsersWishlist() {
        WishlistService service = new WishlistService(wishlistRepository, itemRepository);
        when(wishlistRepository.findByIdAndOwnerId("wishlist-1", "other-user"))
                .thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> service.get("other-user", "wishlist-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        assertEquals("NOT_FOUND", error.getCode());
        verify(wishlistRepository).findByIdAndOwnerId("wishlist-1", "other-user");
    }

    @Test
    void publicReadingDoesNotExposePrivateWishlists() {
        WishlistService service = new WishlistService(wishlistRepository, itemRepository);
        when(wishlistRepository.findByIdAndVisibility("wishlist-1", WishlistVisibility.PUBLIC))
                .thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> service.getPublic("wishlist-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(wishlistRepository).findByIdAndVisibility("wishlist-1", WishlistVisibility.PUBLIC);
    }
}
