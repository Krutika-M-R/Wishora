package app.wishora.gift;

import app.wishora.auth.User;
import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.auth.UserRepository;
import app.wishora.auth.UserStatus;
import app.wishora.common.exception.ApiException;
import app.wishora.gift.GiftRequests.CreateGiftRecordRequest;
import app.wishora.gift.GiftRequests.UpdateGiftRecordStatusRequest;
import java.net.URI;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GiftRecordService {
    private final GiftRecordRepository giftRecordRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;

    public GiftRecordService(
            GiftRecordRepository giftRecordRepository,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository
    ) {
        this.giftRecordRepository = giftRecordRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
    }

    @Transactional(readOnly = true)
    public List<GiftRecordResponse> listReceived(String recipientId) {
        return toResponses(giftRecordRepository.findAllByRecipientIdOrderByGiftDateDescCreatedAtDesc(recipientId));
    }

    @Transactional(readOnly = true)
    public List<GiftRecordResponse> listGiven(String senderId) {
        return toResponses(giftRecordRepository.findAllBySenderIdOrderByGiftDateDescCreatedAtDesc(senderId));
    }

    @Transactional
    public GiftRecordResponse create(String senderId, CreateGiftRecordRequest request) {
        String normalizedEmail = request.recipientEmail().trim().toLowerCase(Locale.ROOT);
        User recipient = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(user -> user.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RECIPIENT_NOT_FOUND",
                        "Could not find an active Wishora account for that email."));
        if (recipient.getId().equals(senderId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_RECIPIENT",
                    "Choose another Wishora member as the recipient.");
        }

        GiftRecord record = giftRecordRepository.saveAndFlush(new GiftRecord(
                senderId,
                recipient.getId(),
                request.giftName().trim(),
                validateImageUrl(request.imageUrl()),
                request.occasion().trim(),
                request.giftDate(),
                blankToNull(request.message())
        ));
        return toResponse(record, profilesFor(List.of(senderId, recipient.getId())));
    }

    @Transactional
    public GiftRecordResponse updateStatus(
            String senderId,
            String giftId,
            UpdateGiftRecordStatusRequest request
    ) {
        GiftRecord record = ownedGift(senderId, giftId);
        if (record.isReceiptConfirmed() && request.status() != GiftRecordStatus.DELIVERED) {
            throw new ApiException(HttpStatus.CONFLICT, "GIFT_ALREADY_RECEIVED",
                    "A gift confirmed by its recipient must remain marked as delivered.");
        }
        record.updateStatus(request.status());
        return toResponse(giftRecordRepository.saveAndFlush(record),
                profilesFor(List.of(record.getSenderId(), record.getRecipientId())));
    }

    @Transactional
    public GiftRecordResponse confirmReceipt(String recipientId, String giftId) {
        GiftRecord record = giftRecordRepository.findByIdForUpdate(giftId)
                .filter(gift -> gift.getRecipientId().equals(recipientId))
                .orElseThrow(this::notFound);
        record.confirmReceipt();
        return toResponse(giftRecordRepository.saveAndFlush(record),
                profilesFor(List.of(record.getSenderId(), record.getRecipientId())));
    }

    private GiftRecord ownedGift(String senderId, String giftId) {
        return giftRecordRepository.findByIdForUpdate(giftId)
                .filter(gift -> gift.getSenderId().equals(senderId))
                .orElseThrow(this::notFound);
    }

    private List<GiftRecordResponse> toResponses(List<GiftRecord> records) {
        List<String> userIds = records.stream()
                .flatMap(record -> java.util.stream.Stream.of(record.getSenderId(), record.getRecipientId()))
                .distinct()
                .toList();
        Map<String, UserProfile> profiles = profilesFor(userIds);
        return records.stream().map(record -> toResponse(record, profiles)).toList();
    }

    private Map<String, UserProfile> profilesFor(List<String> userIds) {
        if (userIds.isEmpty()) return Map.of();
        Map<String, UserProfile> profiles = new HashMap<>();
        userProfileRepository.findAllByUserIdIn(userIds)
                .forEach(profile -> profiles.put(profile.getUserId(), profile));
        return profiles;
    }

    private static GiftRecordResponse toResponse(GiftRecord record, Map<String, UserProfile> profiles) {
        UserProfile sender = profiles.get(record.getSenderId());
        UserProfile recipient = profiles.get(record.getRecipientId());
        return new GiftRecordResponse(
                record.getId(),
                record.getGiftName(),
                record.getImageUrl(),
                sender == null ? "Wishora member" : sender.getDisplayName(),
                sender == null ? null : sender.getAvatarUrl(),
                recipient == null ? "Wishora member" : recipient.getDisplayName(),
                recipient == null ? null : recipient.getAvatarUrl(),
                record.getOccasion(),
                record.getGiftDate(),
                record.getMessage(),
                record.getStatus(),
                record.isReceiptConfirmed(),
                record.getCreatedAt(),
                record.getUpdatedAt()
        );
    }

    private static String validateImageUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) return null;
        String value = imageUrl.trim();
        if (value.startsWith("data:image/jpeg;base64,") || value.startsWith("data:image/png;base64,")) {
            String payload = value.substring(value.indexOf(',') + 1);
            try {
                if (!payload.isEmpty()) {
                    Base64.getDecoder().decode(payload);
                    return value;
                }
            } catch (IllegalArgumentException exception) {
                throw invalidImageUrl();
            }
        }
        try {
            URI uri = URI.create(value);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null) return value;
        } catch (IllegalArgumentException exception) {
            throw invalidImageUrl();
        }
        throw invalidImageUrl();
    }

    private static ApiException invalidImageUrl() {
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                "Gift image must be a JPEG/PNG image or an HTTPS URL.");
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Gift record was not found.");
    }

    public record GiftRecordResponse(
            String id,
            String giftName,
            String imageUrl,
            String senderName,
            String senderAvatarUrl,
            String recipientName,
            String recipientAvatarUrl,
            String occasion,
            java.time.LocalDate giftDate,
            String message,
            GiftRecordStatus status,
            boolean receiptConfirmed,
            java.time.LocalDateTime createdAt,
            java.time.LocalDateTime updatedAt
    ) {}
}
