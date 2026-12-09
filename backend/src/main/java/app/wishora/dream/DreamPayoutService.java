package app.wishora.dream;

import app.wishora.auth.User;
import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.auth.UserRepository;
import app.wishora.common.exception.ApiException;
import app.wishora.dream.DreamRequests.PayoutAccountRequest;
import app.wishora.dream.DreamResponses.PayoutAccount;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DreamPayoutService {
    private final DreamPayoutAccountRepository payoutAccountRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final RazorpayGateway razorpayGateway;

    public DreamPayoutService(
            DreamPayoutAccountRepository payoutAccountRepository,
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            RazorpayGateway razorpayGateway
    ) {
        this.payoutAccountRepository = payoutAccountRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.razorpayGateway = razorpayGateway;
    }

    @Transactional
    public PayoutAccount getStatus(String ownerId) {
        DreamPayoutAccount account = payoutAccountRepository.findByOwnerId(ownerId).orElse(null);
        if (account == null) return new PayoutAccount("NOT_CONNECTED");
        if (account.getRazorpayAccountId() == null) return new PayoutAccount("PENDING");
        return refreshStatus(account);
    }

    @Transactional
    public PayoutAccount connect(String ownerId, PayoutAccountRequest request) {
        requireAdult(ownerId);
        DreamPayoutAccount account = payoutAccountRepository.findByOwnerId(ownerId).orElse(null);
        if (account != null && account.getRazorpayAccountId() != null) {
            return refreshStatus(account);
        }

        User user = userRepository.findById(ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Account was not found."));
        if (account == null) {
            account = payoutAccountRepository.saveAndFlush(new DreamPayoutAccount(ownerId, UUID.randomUUID().toString()));
        }

        JsonNode providerAccount = razorpayGateway.createLinkedAccount(request, account.getReferenceId(), user.getEmail());
        String providerAccountId = providerAccount.path("id").asText();
        if (providerAccountId.isBlank()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "PAYMENT_PROVIDER_ERROR",
                    "Razorpay did not return a linked account.");
        }
        account.connect(providerAccountId, razorpayGateway.isAccountReady(providerAccount));
        payoutAccountRepository.save(account);
        return new PayoutAccount(account.getStatus());
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateStatus(String ownerId, boolean active) {
        payoutAccountRepository.findByOwnerId(ownerId).ifPresent(account -> {
            account.setActive(active);
            payoutAccountRepository.save(account);
        });
    }

    private PayoutAccount refreshStatus(DreamPayoutAccount account) {
        JsonNode providerAccount = razorpayGateway.fetchLinkedAccount(account.getRazorpayAccountId());
        boolean ready = razorpayGateway.isAccountReady(providerAccount);
        account.setActive(ready);
        payoutAccountRepository.save(account);
        return new PayoutAccount(account.getStatus());
    }

    private void requireAdult(String ownerId) {
        UserProfile profile = profileRepository.findByUserId(ownerId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PAYOUT_PROFILE_REQUIRED",
                        "Complete your profile date of birth before setting up dream payouts."));
        if (profile.getDateOfBirth() == null
                || Period.between(profile.getDateOfBirth(), LocalDate.now(ZoneOffset.UTC)).getYears() < 18) {
            throw new ApiException(HttpStatus.FORBIDDEN, "PAYOUT_AGE_RESTRICTED",
                    "Dream payout accounts are available only to adults aged 18 or over.");
        }
    }
}
