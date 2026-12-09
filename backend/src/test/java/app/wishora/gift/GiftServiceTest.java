package app.wishora.gift;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.common.exception.ApiException;
import app.wishora.gift.GiftRequests.SaveGiftRequest;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class GiftServiceTest {
    @Mock
    private SavedGiftRepository savedGiftRepository;

    @Test
    void searchReturnsExternalSearchLinksWithoutFabricatedProducts() {
        GiftSearchResponse response = new GiftService(savedGiftRepository)
                .search("birthday gift", "Books", null);

        assertFalse(response.catalogAvailable());
        assertTrue(response.catalogMessage().contains("No products are fabricated"));
        assertEquals(4, response.stores().size());
        assertTrue(response.stores().stream().allMatch(store -> !store.catalogAvailable()));
        assertTrue(response.stores().get(0).searchUrl().contains("Books+birthday+gift"));
    }

    @Test
    void searchCanBeLimitedToOneStore() {
        GiftSearchResponse response = new GiftService(savedGiftRepository)
                .search("watch", "", GiftStore.MYNTRA);

        assertEquals(1, response.stores().size());
        assertEquals(GiftStore.MYNTRA, response.stores().get(0).store());
        assertTrue(response.stores().get(0).searchUrl().contains("myntra.com"));
    }

    @Test
    void saveRejectsProductUrlsOutsideSelectedStore() {
        GiftService service = new GiftService(savedGiftRepository);

        ApiException error = assertThrows(ApiException.class, () -> service.save(
                "owner-1",
                new SaveGiftRequest("Gift", GiftStore.AMAZON, "https://example.com/product", BigDecimal.TEN)
        ));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
        assertEquals("VALIDATION_ERROR", error.getCode());
    }

    @Test
    void deleteOnlyLooksUpGiftOwnedByCurrentUser() {
        GiftService service = new GiftService(savedGiftRepository);
        when(savedGiftRepository.findByIdAndOwnerId("gift-1", "owner-2"))
                .thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> service.delete("owner-2", "gift-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(savedGiftRepository).findByIdAndOwnerId("gift-1", "owner-2");
    }
}
