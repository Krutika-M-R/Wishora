package app.wishora.gift;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.auth.User;
import app.wishora.auth.UserProfileRepository;
import app.wishora.auth.UserRepository;
import app.wishora.auth.UserStatus;
import app.wishora.common.exception.ApiException;
import app.wishora.gift.GiftRequests.CreateGiftRecordRequest;
import app.wishora.gift.GiftRequests.UpdateGiftRecordStatusRequest;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class GiftRecordServiceTest {
    @Mock
    private GiftRecordRepository giftRecordRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserProfileRepository userProfileRepository;

    @Test
    void createResolvesRecipientAndStoresGiftWithTrimmedDetails() {
        User recipient = mock(User.class);
        when(recipient.getId()).thenReturn("recipient-1");
        when(recipient.getStatus()).thenReturn(UserStatus.ACTIVE);
        when(userRepository.findByEmailIgnoreCase("recipient@example.com")).thenReturn(Optional.of(recipient));
        when(userProfileRepository.findAllByUserIdIn(anyCollection())).thenReturn(List.of());
        when(giftRecordRepository.saveAndFlush(any(GiftRecord.class))).thenAnswer(invocation -> invocation.getArgument(0));

        GiftRecordService service = service();
        var response = service.create("sender-1", new CreateGiftRecordRequest(
                " Recipient@Example.com ", "  A book  ", "data:image/jpeg;base64,QQ==", "  Birthday  ",
                LocalDate.of(2026, 12, 25), "  Enjoy!  "));

        assertEquals("A book", response.giftName());
        assertEquals("Birthday", response.occasion());
        assertEquals("data:image/jpeg;base64,QQ==", response.imageUrl());
        assertEquals("Enjoy!", response.message());
        assertEquals(GiftRecordStatus.PLANNED, response.status());
        verify(userRepository).findByEmailIgnoreCase("recipient@example.com");
    }

    @Test
    void createRejectsSendingGiftToSelf() {
        User sender = mock(User.class);
        when(sender.getId()).thenReturn("sender-1");
        when(sender.getStatus()).thenReturn(UserStatus.ACTIVE);
        when(userRepository.findByEmailIgnoreCase("sender@example.com")).thenReturn(Optional.of(sender));

        ApiException error = assertThrows(ApiException.class, () -> service().create(
                "sender-1",
                new CreateGiftRecordRequest("sender@example.com", "Gift", null, "Birthday",
                        LocalDate.of(2026, 12, 25), null)));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
    }

    @Test
    void createRejectsInvalidImageData() {
        User recipient = mock(User.class);
        when(recipient.getId()).thenReturn("recipient-1");
        when(recipient.getStatus()).thenReturn(UserStatus.ACTIVE);
        when(userRepository.findByEmailIgnoreCase("recipient@example.com")).thenReturn(Optional.of(recipient));

        ApiException error = assertThrows(ApiException.class, () -> service().create(
                "sender-1",
                new CreateGiftRecordRequest("recipient@example.com", "Gift", "data:image/jpeg;base64,not-base64",
                        "Birthday", LocalDate.of(2026, 12, 25), null)));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
    }

    @Test
    void senderCannotUpdateAnotherUsersGift() {
        GiftRecord record = new GiftRecord("sender-1", "recipient-1", "A book", null, "Birthday",
                LocalDate.of(2026, 12, 25), null);
        when(giftRecordRepository.findByIdForUpdate("gift-1")).thenReturn(Optional.of(record));

        ApiException error = assertThrows(ApiException.class, () -> service().updateStatus(
                "other-sender", "gift-1", new UpdateGiftRecordStatusRequest(GiftRecordStatus.PURCHASED)));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
    }

    @Test
    void recipientConfirmationMarksGiftDelivered() {
        GiftRecord record = new GiftRecord("sender-1", "recipient-1", "A book", null, "Birthday",
                LocalDate.of(2026, 12, 25), null);
        when(giftRecordRepository.findByIdForUpdate("gift-1")).thenReturn(Optional.of(record));
        when(giftRecordRepository.saveAndFlush(record)).thenReturn(record);
        when(userProfileRepository.findAllByUserIdIn(anyCollection())).thenReturn(List.of());

        var response = service().confirmReceipt("recipient-1", "gift-1");

        assertTrue(response.receiptConfirmed());
        assertEquals(GiftRecordStatus.DELIVERED, response.status());
        verify(giftRecordRepository).saveAndFlush(record);
    }

    @Test
    void onlyRecipientCanConfirmGiftReceipt() {
        GiftRecord record = new GiftRecord("sender-1", "recipient-1", "A book", null, "Birthday",
                LocalDate.of(2026, 12, 25), null);
        when(giftRecordRepository.findByIdForUpdate("gift-1")).thenReturn(Optional.of(record));

        ApiException error = assertThrows(ApiException.class, () -> service().confirmReceipt("sender-1", "gift-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        assertFalse(record.isReceiptConfirmed());
        verify(giftRecordRepository, never()).saveAndFlush(any(GiftRecord.class));
    }

    private GiftRecordService service() {
        return new GiftRecordService(giftRecordRepository, userRepository, userProfileRepository);
    }
}
