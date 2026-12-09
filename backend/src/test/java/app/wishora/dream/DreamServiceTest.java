package app.wishora.dream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.wishora.common.exception.ApiException;
import app.wishora.auth.User;
import app.wishora.auth.UserRepository;
import app.wishora.auth.UserProfile;
import app.wishora.auth.UserProfileRepository;
import app.wishora.dream.DreamRequests.DreamRequest;
import app.wishora.dream.DreamRequests.ManualContributionRequest;
import app.wishora.dream.DreamRequests.ContributionDecisionRequest;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class DreamServiceTest {
    @Mock
    private DreamRepository dreamRepository;

    @Mock
    private DreamContributionRepository contributionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserProfileRepository userProfileRepository;

    @Mock
    private DreamMilestoneRepository milestoneRepository;

    @Test
    void dreamSummariesIncludeOnlyConfirmedSupportersWithTheirAmountsAndProfilePhotos() {
        Dream dream = dream("owner-1", "120.00");
        DreamContribution linkedSupport = new DreamContribution(
                dream.getId(), "Taylor", new BigDecimal("25.50"), null,
                "CONFIRMED", "UPI", "UPI123456", "supporter-1");
        linkedSupport.beforeInsert();
        DreamContribution anonymousSupport = new DreamContribution(
                dream.getId(), "Morgan", new BigDecimal("10.00"), null,
                "CONFIRMED", "OFFLINE", null);
        anonymousSupport.beforeInsert();
        UserProfile profile = new UserProfile("supporter-1", "Taylor", "Woman", 30);
        profile.updateProfile("Taylor", "Woman", 30, null, null, null, "data:image/jpeg;base64,aGVsbG8=");
        DreamService service = service();
        when(dreamRepository.findAllByOwnerIdOrderByCreatedAtDesc("owner-1")).thenReturn(java.util.List.of(dream));
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(new BigDecimal("35.50"));
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED")))
                .thenReturn(java.util.List.of(linkedSupport, anonymousSupport));
        when(userProfileRepository.findAllByUserIdIn(java.util.List.of("supporter-1")))
                .thenReturn(java.util.List.of(profile));

        var summary = service.list("owner-1").get(0);

        assertEquals(new BigDecimal("35.50"), summary.paidAmount());
        assertEquals(2, summary.contributors().size());
        assertEquals("Taylor", summary.contributors().get(0).contributorName());
        assertEquals(new BigDecimal("25.50"), summary.contributors().get(0).amount());
        assertEquals("data:image/jpeg;base64,aGVsbG8=", summary.contributors().get(0).avatarUrl());
        assertEquals("Morgan", summary.contributors().get(1).contributorName());
        assertEquals(new BigDecimal("10.00"), summary.contributors().get(1).amount());
        assertNull(summary.contributors().get(1).avatarUrl());
        verify(contributionRepository).findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED"));
    }

    @Test
    void crossOwnerDreamCannotBeReadOrDeleted() {
        DreamService service = service();
        when(dreamRepository.findByIdAndOwnerId("dream-1", "owner-2")).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> service.delete("owner-2", "dream-1"));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(dreamRepository).findByIdAndOwnerId("dream-1", "owner-2");
    }

    @Test
    void progressCountsOnlyCapturedPaymentsAndPersonalSavings() {
        Dream dream = dream("owner-1", "120.00");
        DreamService service = service();
        when(dreamRepository.findByShareCode(dream.getShareCode())).thenReturn(Optional.of(dream));
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(new BigDecimal("25.00"));
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(new BigDecimal("10.00"));
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                org.mockito.ArgumentMatchers.eq(dream.getId()), org.mockito.ArgumentMatchers.anyList()))
                .thenReturn(java.util.List.of());
        when(userRepository.findById("owner-1")).thenReturn(Optional.of(new User("owner@example.com")));

        var response = service.getShared(dream.getShareCode());

        assertEquals(new BigDecimal("35.00"), response.collectedAmount());
        assertEquals(new BigDecimal("25.00"), response.paidAmount());
        assertEquals(new BigDecimal("10.00"), response.personalSavingsAmount());
        assertEquals(new BigDecimal("29.17"), response.progress());
        assertEquals(false, response.paymentsEnabled());
    }

    @Test
    void manualContributionRemainsPendingUntilOwnerConfirmsIt() {
        Dream dream = dream("owner-1", "120.00");
        DreamService service = service();
        User owner = new User("owner@example.com");
        owner.setUpiId("owner@bank");
        UserProfile contributorProfile = new UserProfile("supporter-1", "Taylor", "Woman", 30);
        when(dreamRepository.findByShareCodeForUpdate(dream.getShareCode())).thenReturn(Optional.of(dream));
        when(userRepository.findById("owner-1")).thenReturn(Optional.of(owner));
        when(userProfileRepository.findByUserId("supporter-1")).thenReturn(Optional.of(contributorProfile));
        when(contributionRepository.totalForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.totalPendingForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.existsByTransactionReferenceIgnoreCase("UPI123456"))
                .thenReturn(false);
        when(contributionRepository.saveAndFlush(org.mockito.ArgumentMatchers.any(DreamContribution.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                org.mockito.ArgumentMatchers.eq(dream.getId()), org.mockito.ArgumentMatchers.anyList()))
                .thenReturn(java.util.List.of());
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(BigDecimal.ZERO);

        var response = service.addManualContribution(dream.getShareCode(), "supporter-1",
                new ManualContributionRequest("Taylor", new BigDecimal("25.00"), null, "UPI123456", false));

        assertEquals(BigDecimal.ZERO, response.collectedAmount());
        assertEquals(0, response.contributions().size());
        verify(contributionRepository).findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED"));
        verify(contributionRepository).saveAndFlush(org.mockito.ArgumentMatchers.argThat(
                contribution -> "PENDING".equals(contribution.getPaymentStatus())
                        && "UPI".equals(contribution.getContributionSource())
                        && "supporter-1".equals(contribution.getContributorUserId())));
    }

    @Test
    void sharedDreamResponsesHidePendingEntriesAndRespectContributorPrivacy() {
        Dream dream = dream("owner-1", "120.00");
        dream.update("A trip", null, null, new BigDecimal("120.00"), null,
                true, false, false, true, false);
        DreamContribution confirmed = new DreamContribution(
                dream.getId(), "Taylor", new BigDecimal("25.00"), "A private note",
                "CONFIRMED", "UPI", "UPI123456", "supporter-1");
        DreamService service = service();
        when(dreamRepository.findByShareCode(dream.getShareCode())).thenReturn(Optional.of(dream));
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(new BigDecimal("25.00"));
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED"))).thenReturn(java.util.List.of(confirmed));
        when(userRepository.findById("owner-1")).thenReturn(Optional.of(new User("owner@example.com")));
        when(userProfileRepository.findAllByUserIdIn(java.util.List.of("supporter-1")))
                .thenReturn(java.util.List.of(new UserProfile("supporter-1", "Taylor", "Woman", 30)));

        var response = service.getShared(dream.getShareCode());

        assertNull(response.collectedAmount());
        assertNull(response.progress());
        assertEquals(1, response.contributions().size());
        assertEquals("Anonymous supporter", response.contributions().get(0).contributorName());
        assertNull(response.contributions().get(0).amount());
        assertNull(response.contributions().get(0).message());
        assertNull(response.contributions().get(0).avatarUrl());
        verify(contributionRepository).findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED"));
    }

    @Test
    void privateDreamCannotBeReadOrContributedToBySomeoneWithItsShareCode() {
        Dream dream = dream("owner-1", "120.00");
        dream.update("A trip", null, null, new BigDecimal("120.00"), null,
                false, true, true, true, true);
        DreamService service = service();
        when(dreamRepository.findByShareCode(dream.getShareCode())).thenReturn(Optional.of(dream));

        ApiException error = assertThrows(ApiException.class, () -> service.getShared(dream.getShareCode(), "visitor"));
        ApiException contributionError = assertThrows(ApiException.class, () -> service.addManualContribution(
                dream.getShareCode(), "visitor",
                new ManualContributionRequest("Taylor", new BigDecimal("25.00"), null, "UPI123456", false)));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        assertEquals(HttpStatus.NOT_FOUND, contributionError.getStatus());
        verify(contributionRepository, never()).findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyList());
    }

    @Test
    void anonymousSupporterNameIsHiddenEvenWhenDreamDisplaysNames() {
        Dream dream = dream("owner-1", "120.00");
        DreamContribution contribution = new DreamContribution(
                dream.getId(), "Taylor", new BigDecimal("25.00"), "A kind note",
                "CONFIRMED", "UPI", "UPI123456");
        contribution.setAnonymous(true);
        DreamService service = service();
        when(dreamRepository.findByShareCode(dream.getShareCode())).thenReturn(Optional.of(dream));
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(new BigDecimal("25.00"));
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                dream.getId(), java.util.List.of("PAID", "CONFIRMED"))).thenReturn(java.util.List.of(contribution));

        var response = service.getShared(dream.getShareCode());

        assertEquals("Anonymous supporter", response.contributions().get(0).contributorName());
        assertEquals(new BigDecimal("25.00"), response.contributions().get(0).amount());
        assertEquals("A kind note", response.contributions().get(0).message());
    }

    @Test
    void recordsOnlyNewMilestonesThatTheCurrentConfirmedTotalHasReached() {
        Dream dream = dream("owner-1", "100.00");
        when(contributionRepository.totalForDream(dream.getId())).thenReturn(new BigDecimal("80.00"));
        when(milestoneRepository.existsByDreamIdAndPercentage(dream.getId(), (short) 25)).thenReturn(true);
        when(milestoneRepository.existsByDreamIdAndPercentage(dream.getId(), (short) 50)).thenReturn(true);
        when(milestoneRepository.existsByDreamIdAndPercentage(dream.getId(), (short) 75)).thenReturn(false);

        service().recordMilestones(dream);

        ArgumentCaptor<DreamMilestone> milestone = ArgumentCaptor.forClass(DreamMilestone.class);
        verify(milestoneRepository).saveAndFlush(milestone.capture());
        assertEquals(75, milestone.getValue().getPercentage());
    }

    @Test
    void anonymousContributionIsRejectedWhenDreamOwnerDisabledIt() {
        Dream dream = dream("owner-1", "120.00");
        dream.update("A trip", null, null, new BigDecimal("120.00"), null,
                true, true, true, false, true);
        DreamService service = service();
        User owner = new User("owner@example.com");
        owner.setUpiId("owner@bank");
        when(dreamRepository.findByShareCodeForUpdate(dream.getShareCode())).thenReturn(Optional.of(dream));
        when(userRepository.findById("owner-1")).thenReturn(Optional.of(owner));

        ApiException error = assertThrows(ApiException.class, () -> service.addManualContribution(
                dream.getShareCode(), "supporter",
                new ManualContributionRequest("Taylor", new BigDecimal("25.00"), null, "UPI123456", true)));

        assertEquals("ANONYMOUS_CONTRIBUTIONS_DISABLED", error.getCode());
        verify(contributionRepository, never()).saveAndFlush(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void ownerConfirmationAddsContributionToProgress() {
        Dream dream = dream("owner-1", "120.00");
        DreamContribution contribution = new DreamContribution(
                dream.getId(), "Taylor", new BigDecimal("25.00"), null, "PENDING", "UPI", "UPI123456");
        DreamService service = service();
        when(dreamRepository.findByIdAndOwnerIdForUpdate(dream.getId(), "owner-1"))
                .thenReturn(Optional.of(dream));
        when(contributionRepository.findByIdAndDreamIdForUpdate("contribution-1", dream.getId()))
                .thenReturn(Optional.of(contribution));
        when(contributionRepository.totalForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.totalPaidForDream(dream.getId())).thenReturn(new BigDecimal("25.00"));
        when(contributionRepository.totalSelfSavedForDream(dream.getId())).thenReturn(BigDecimal.ZERO);
        when(contributionRepository.findAllByDreamIdAndPaymentStatusInOrderByCreatedAtDesc(
                org.mockito.ArgumentMatchers.eq(dream.getId()), org.mockito.ArgumentMatchers.anyList()))
                .thenReturn(java.util.List.of(contribution));
        when(userRepository.findById("owner-1")).thenReturn(Optional.of(new User("owner@example.com")));

        var response = service.decideContribution(
                "owner-1", dream.getId(), "contribution-1", new ContributionDecisionRequest("CONFIRMED"));

        assertEquals("CONFIRMED", contribution.getPaymentStatus());
        assertEquals(new BigDecimal("25.00"), response.collectedAmount());
        assertEquals("CONFIRMED", response.contributions().get(0).status());
    }

    @Test
    void anotherUserCannotReviewAnOwnersContribution() {
        DreamService service = service();
        when(dreamRepository.findByIdAndOwnerIdForUpdate("dream-1", "intruder"))
                .thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> service.decideContribution(
                "intruder", "dream-1", "contribution-1", new ContributionDecisionRequest("CONFIRMED")));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(contributionRepository, never()).findByIdAndDreamIdForUpdate(
                "contribution-1", "dream-1");
    }

    @Test
    void createRejectsUnsupportedImageUrls() {
        DreamService service = service();

        ApiException error = assertThrows(ApiException.class, () -> service.create(
                "owner-1", new DreamRequest("A trip", null, "http://example.com/image.jpg", BigDecimal.TEN,
                        null, null, null, null, null, null)));

        assertEquals("VALIDATION_ERROR", error.getCode());
        verify(dreamRepository, never()).saveAndFlush(org.mockito.ArgumentMatchers.any(Dream.class));
    }

    private DreamService service() {
        return new DreamService(
                dreamRepository, contributionRepository, userRepository, userProfileRepository, milestoneRepository);
    }

    private static Dream dream(String ownerId, String target) {
        Dream dream = new Dream(ownerId, "A trip", null, null, new BigDecimal(target));
        dream.beforeInsert();
        return dream;
    }
}
