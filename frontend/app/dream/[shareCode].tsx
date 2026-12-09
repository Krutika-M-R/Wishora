import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import * as ExpoLinking from "expo-linking";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { useAuthStore } from "../../stores/auth-store";
import { colors, radii, shadows, sizing, spacing } from "../../theme/tokens";

type Contribution = {
  id: string;
  contributorName: string;
  amount: number | null;
  message: string | null;
  avatarUrl: string | null;
  type: string;
  createdAt: string | null;
  status: "PENDING" | "CONFIRMED" | "REJECTED";
  transactionReference: string | null;
  anonymous: boolean;
};

type DreamMilestone = {
  percentage: number;
  createdAt: string;
  celebrated: boolean;
};

type SharedDream = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetBudget: number;
  targetDate: string | null;
  collectedAmount: number | null;
  paidAmount: number | null;
  personalSavingsAmount: number | null;
  progress: number | null;
  ownerUpiId: string | null;
  isOwner: boolean;
  publiclyVisible: boolean;
  showContributorNames: boolean;
  showContributionAmounts: boolean;
  allowAnonymousContributions: boolean;
  showSupporterMessages: boolean;
  shareCode: string;
  contributions: Contribution[];
  milestones: DreamMilestone[];
};

type FormMode = "upi" | "personalSavings" | "editUpi" | "editOffline" | null;

const DISCLAIMER =
  "Wishora does not process or hold payments. Contributions are transferred directly to the dream owner's UPI account. Contributions are recorded manually and are not automatically verified by Wishora.";

function money(value: number) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function dateLabel(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "♡";
}

export default function SharedDreamScreen() {
  const router = useRouter();
  const { shareCode } = useLocalSearchParams<{ shareCode?: string }>();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [dream, setDream] = useState<SharedDream | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [contributorName, setContributorName] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [anonymousContribution, setAnonymousContribution] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [savingImage, setSavingImage] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [editingContributionId, setEditingContributionId] = useState<string | null>(null);
  const [milestoneCelebration, setMilestoneCelebration] = useState<number | null>(null);

  const loadDream = useCallback(async () => {
    if (!shareCode) {
      setError("This dream link is invalid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await apiClient<SharedDream>(`/dreams/shared/${encodeURIComponent(shareCode)}`);
      if (!response.data) throw new Error("This dream could not be found.");
      setDream(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load this dream.");
    } finally {
      setLoading(false);
    }
  }, [shareCode]);

  useEffect(() => {
    void loadDream();
  }, [loadDream]);

  async function chooseDreamImage() {
    if (!dream?.isOwner) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Photo access needed", "Allow Wishora to access your gallery to choose a dream image.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.45,
        base64: true
      });
      if (result.canceled) return;
      const photo = result.assets[0];
      if (!photo.base64 || (photo.mimeType !== "image/jpeg" && photo.mimeType !== "image/png")) {
        Alert.alert("Image not supported", "Choose a JPEG or PNG image.");
        return;
      }
      const imageUrl = `data:${photo.mimeType};base64,${photo.base64}`;
      if (imageUrl.length > 1_000_000) {
        Alert.alert("Image is too large", "Choose a smaller photo for this dream.");
        return;
      }

      setSavingImage(true);
      setError("");
      try {
        const response = await apiClient<SharedDream>(`/dreams/${dream.id}`, {
          method: "PUT",
          body: JSON.stringify({
            title: dream.title,
            description: dream.description,
            imageUrl,
            targetBudget: Number(dream.targetBudget),
            targetDate: dream.targetDate,
            publiclyVisible: dream.publiclyVisible,
            showContributorNames: dream.showContributorNames,
            showContributionAmounts: dream.showContributionAmounts,
            allowAnonymousContributions: dream.allowAnonymousContributions,
            showSupporterMessages: dream.showSupporterMessages
          })
        });
        if (!response.data) throw new Error("The dream photo could not be saved.");
        setDream(response.data);
        Alert.alert("Dream photo saved", "The photo has been added to your dream.");
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : "Could not save your dream photo.");
      } finally {
        setSavingImage(false);
      }
    } catch {
      Alert.alert("Photo unavailable", "Could not open your gallery. Please try again.");
    }
  }

  useEffect(() => {
    const milestone = dream?.milestones.find((item) => !item.celebrated);
    if (!dream?.isOwner || !milestone) return;
    setMilestoneCelebration(milestone.percentage);
    void apiClient<void>(`/dreams/${dream.id}/milestones/${milestone.percentage}/celebrate`, {
      method: "POST"
    }).then(() => {
      setDream((current) => current && current.id === dream.id
        ? {
          ...current,
          milestones: current.milestones.map((item) => item.percentage === milestone.percentage
            ? { ...item, celebrated: true }
            : item)
        }
        : current);
    }).catch((requestError: unknown) => {
      setError(requestError instanceof Error ? requestError.message : "Could not save this dream milestone.");
    });
  }, [dream]);

  useEffect(() => {
    if (milestoneCelebration === null) return;
    const timeout = setTimeout(() => setMilestoneCelebration(null), 4500);
    return () => clearTimeout(timeout);
  }, [milestoneCelebration]);

  function resetForm() {
    setFormMode(null);
    setEditingContributionId(null);
    setContributorName("");
    setAmount("");
    setMessage("");
    setTransactionReference("");
    setAnonymousContribution(false);
    setFormError("");
  }

  function openForm(mode: Exclude<FormMode, null>, contribution?: Contribution) {
    setFormMode(mode);
    setFormError("");
    setEditingContributionId(contribution?.id ?? null);
    setContributorName(contribution?.contributorName ?? "");
    setAmount(contribution ? String(contribution.amount) : "");
    setMessage(contribution?.message ?? "");
    setTransactionReference(contribution?.transactionReference ?? "");
    setAnonymousContribution(contribution?.anonymous ?? false);
  }

  async function openUpiApp() {
    if (!dream?.ownerUpiId) return;
    const contributionAmount = Number(amount);
    if (!Number.isFinite(contributionAmount) || contributionAmount <= 0) {
      setFormError("Enter an amount before opening your UPI app.");
      return;
    }
    const params = [
      `pa=${encodeURIComponent(dream.ownerUpiId)}`,
      `pn=${encodeURIComponent("Wishora dream owner")}`,
      `am=${encodeURIComponent(contributionAmount.toFixed(2))}`,
      "cu=INR",
      `tn=${encodeURIComponent(`Dream: ${dream.title}`)}`
    ].join("&");
    try {
      await ExpoLinking.openURL(`upi://pay?${params}`);
    } catch {
      setFormError("Could not open a UPI app. Copy the UPI ID and pay from your UPI app instead.");
    }
  }

  async function submitContribution() {
    if (!dream) return;
    const contributionAmount = Number(amount);
    const isPersonalSavings = formMode === "personalSavings";
    const originalAmount = formMode === "editOffline" || formMode === "editUpi"
      ? Number(dream.contributions.find((item) => item.id === editingContributionId)?.amount ?? 0)
      : 0;
    const maximumAmount = Math.min(100000, remaining + originalAmount);
    if (!isPersonalSavings && !contributorName.trim()) {
      setFormError("Enter the contributor's name.");
      return;
    }
    if (!Number.isFinite(contributionAmount) || contributionAmount <= 0
        || contributionAmount > maximumAmount) {
      setFormError(`Enter an amount up to ${money(maximumAmount)}.`);
      return;
    }
    const isOffline = formMode === "editOffline";
    const reference = transactionReference.trim();
    if (!isPersonalSavings && !isOffline && !/^[A-Za-z0-9/-]{6,80}$/.test(reference)) {
      setFormError("Enter the 6–80 character transaction reference or UTR from your UPI app.");
      return;
    }
    if (formMode === "upi" && !dream.ownerUpiId) {
      setFormError("The dream owner has not added a UPI ID yet.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      const path = isPersonalSavings
        ? `/dreams/${dream.id}/personal-savings`
        : formMode === "upi"
          ? `/dreams/shared/${encodeURIComponent(shareCode ?? "")}/contributions`
          : `/dreams/${dream.id}/contributions/${editingContributionId}`;
      const response = await apiClient<SharedDream>(path, {
        method: formMode === "editOffline" || formMode === "editUpi" ? "PUT" : "POST",
        body: JSON.stringify(isPersonalSavings
          ? { amount: contributionAmount, message: message.trim() || null }
          : {
            contributorName: contributorName.trim(),
            amount: contributionAmount,
            message: message.trim() || null,
            transactionReference: reference || null,
            ...(formMode === "upi" ? { anonymous: anonymousContribution } : {})
          })
      });
      if (!response.data) throw new Error("The contribution could not be recorded.");
      setDream(response.data);
      resetForm();
      Alert.alert(
        formMode === "upi" ? "Contribution submitted" : isPersonalSavings ? "Savings added" : "Contribution saved",
        isPersonalSavings
          ? "Your personal savings were added to the dream. No payment was made."
          : formMode === "upi"
          ? "It is pending until the dream owner confirms the payment."
          : "The contribution has been recorded."
      );
    } catch (requestError) {
      setFormError(requestError instanceof Error ? requestError.message : "Could not record this contribution.");
    } finally {
      setSubmitting(false);
    }
  }

  async function reviewContribution(contributionId: string, status: "CONFIRMED" | "REJECTED") {
    if (!dream) return;
    setReviewingId(contributionId);
    setError("");
    try {
      const response = await apiClient<SharedDream>(
        `/dreams/${dream.id}/contributions/${contributionId}`,
        { method: "PATCH", body: JSON.stringify({ status }) }
      );
      if (!response.data) throw new Error("The contribution could not be updated.");
      setDream(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update the contribution.");
    } finally {
      setReviewingId(null);
    }
  }

  async function shareDream() {
    if (!dream) return;
    if (!dream.publiclyVisible) {
      Alert.alert("This dream is private", "Turn on share-link visibility in Edit before sharing this dream.");
      return;
    }
    try {
      const url = `wishora://dream/${dream.shareCode}`;
      await Share.share({
        title: `Help ${dream.title} come true`,
        message: `Help this dream come true: ${dream.title}\n${url}\nPay directly to the owner's UPI ID and submit your transaction reference.`
      });
    } catch {
      Alert.alert("Could not share dream", "Please try sharing the dream again.");
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]}>
        <View style={styles.state}><ActivityIndicator color={colors.purple} /><Text style={styles.stateText}>Loading dream…</Text></View>
      </SafeAreaView>
    );
  }

  if (!dream) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]}>
        <View style={styles.topbar}><BackButton onPress={() => router.back()} /><BrandMark compact /><View style={styles.spacer} /></View>
        <View style={styles.state}><Text style={styles.errorTitle}>Dream unavailable</Text><Text style={styles.stateText}>{error || "This link may have expired."}</Text></View>
      </SafeAreaView>
    );
  }

  const amountsVisible = dream.isOwner || dream.showContributionAmounts;
  const collectedAmount = Number(dream.collectedAmount ?? 0);
  const remaining = amountsVisible
    ? Math.max(0, Number(dream.targetBudget) - collectedAmount)
    : Number(dream.targetBudget);
  const reachedMilestones = dream.milestones.filter((item) => item.percentage <= Number(dream.progress ?? 0));
  const latestMilestone = reachedMilestones.length
    ? reachedMilestones[reachedMilestones.length - 1]
    : null;

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.topbar}><BackButton onPress={() => router.back()} /><BrandMark compact /><View style={styles.spacer} /></View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {error ? <View accessibilityRole="alert" style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></View> : null}
        <View style={styles.dreamCard}>
          {dream.imageUrl
            ? <Image source={{ uri: dream.imageUrl }} style={styles.heroImage} />
            : <View style={styles.heroPlaceholder}><Text style={styles.heroPlaceholderText}>✦</Text></View>}
          {dream.isOwner ? (
            <Pressable
              accessibilityRole="button"
              disabled={savingImage}
              onPress={() => void chooseDreamImage()}
              style={[styles.secondaryButton, savingImage && styles.disabled]}
            >
              {savingImage
                ? <ActivityIndicator color={colors.purple} />
                : <Text style={styles.secondaryButtonText}>{dream.imageUrl ? "Change dream photo" : "Add dream photo"}</Text>}
            </Pressable>
          ) : null}
          <Text style={styles.eyebrow}>A DREAM WORTH SHARING 💜</Text>
          <Text style={styles.title}>{dream.title}</Text>
          {dream.description ? <Text style={styles.description}>{dream.description}</Text> : null}
          {dream.targetDate ? <Text style={styles.targetDate}>Aiming for {dateLabel(`${dream.targetDate}T00:00:00`)}</Text> : null}
          {amountsVisible ? (
            <>
              <View style={styles.progressNumbers}>
                <Text style={styles.collected}>{money(collectedAmount)}</Text>
                <Text style={styles.target}>of {money(dream.targetBudget)}</Text>
              </View>
              <Text style={styles.fundingBreakdown}>{money(Number(dream.paidAmount ?? 0))} confirmed · {money(Number(dream.personalSavingsAmount ?? 0))} saved personally</Text>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, Number(dream.progress ?? 0)))}%` }]} /></View>
              <View style={styles.progressLabels}><Text style={styles.progressPercent}>{Math.round(Number(dream.progress ?? 0))}% reached</Text><Text style={styles.remaining}>{money(remaining)} remaining</Text></View>
            </>
          ) : (
            <View style={styles.privateProgress}>
              <Text style={styles.privateProgressTitle}>Progress details are private</Text>
              <Text style={styles.target}>Target · {money(dream.targetBudget)}</Text>
            </View>
          )}
          {amountsVisible && Number(dream.progress ?? 0) >= 100 ? (
            <View accessibilityRole="status" style={styles.milestoneCard}>
              <Text style={styles.milestoneSparkle}>🎉 ✨ 🎉</Text>
              <Text style={styles.milestoneTitle}>Dream achieved — what a beautiful moment!</Text>
              <Text style={styles.milestoneSubtitle}>This dream reached its goal. Thank you to everyone who helped 💜</Text>
            </View>
          ) : milestoneCelebration !== null ? (
            <View accessibilityRole="alert" style={styles.milestoneCard}>
              <Text style={styles.milestoneSparkle}>✨ 🎉 ✨</Text>
              <Text style={styles.milestoneTitle}>Your dream reached {milestoneCelebration}%!</Text>
              <Text style={styles.milestoneSubtitle}>Every little step brought you here 💜</Text>
            </View>
          ) : amountsVisible && latestMilestone ? (
            <View accessibilityRole="status" style={styles.milestoneCard}>
              <Text style={styles.milestoneSparkle}>✨</Text>
              <Text style={styles.milestoneTitle}>A lovely milestone: {latestMilestone.percentage}% reached!</Text>
              <Text style={styles.milestoneSubtitle}>Every little step brought this dream closer 💜</Text>
            </View>
          ) : null}
          <View style={dream.isOwner ? styles.ownerContributionPanel : styles.contributePanel}>
            {dream.isOwner ? (
              <Pressable accessibilityRole="button" onPress={() => openForm("personalSavings")} style={[styles.contributeButton, styles.ownerSavingsButton]}>
                <Text style={styles.contributeButtonText}>＋  Add my savings</Text>
              </Pressable>
            ) : (
              <>
                <Text style={styles.cardTitle}>Help this dream come true</Text>
                <Text style={styles.cardSubtitle}>
                  {dream.ownerUpiId
                    ? <>Add money to help them reach it faster. Pay directly to <Text style={styles.upiId}>{dream.ownerUpiId}</Text>.</>
                    : "The dream owner has not added a UPI ID yet."}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={!dream.ownerUpiId || remaining <= 0}
                  onPress={() => openForm("upi")}
                  style={[styles.contributeButton, (!dream.ownerUpiId || remaining <= 0) && styles.disabled]}
                >
                  <Text style={styles.contributeButtonText}>{remaining <= 0 ? "Dream goal reached" : "＋  Add money to reach it faster"}</Text>
                </Pressable>
              </>
            )}
            {formMode ? (
              <View style={styles.form}>
                <Text style={styles.formTitle}>
                  {formMode === "personalSavings" ? "Add your personal savings" : formMode === "upi" ? "Contribute to this dream" : formMode === "editUpi" ? "Edit UPI contribution" : "Edit received contribution"}
                </Text>
                {formMode === "upi" ? (
                  <>
                    <Text style={styles.cardSubtitle}>Pay from your UPI app, then submit the transaction reference or UTR below.</Text>
                    <Text style={styles.label}>Recipient UPI ID</Text>
                    <Text selectable style={styles.recipient}>{dream.ownerUpiId}</Text>
                  </>
                ) : null}
                {formMode !== "personalSavings" ? (
                  <>
                    <Text style={styles.label}>Contributor name</Text>
                    <TextInput value={contributorName} onChangeText={setContributorName} maxLength={80} placeholder="Name" placeholderTextColor={colors.textMuted} style={styles.input} />
                  </>
                ) : null}
                {formMode === "upi" && dream.allowAnonymousContributions ? (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: anonymousContribution }}
                    onPress={() => setAnonymousContribution((value) => !value)}
                    style={styles.anonymousOption}
                  >
                    <View style={[styles.anonymousCheck, anonymousContribution && styles.anonymousCheckSelected]}>
                      <Text style={styles.anonymousCheckText}>{anonymousContribution ? "✓" : ""}</Text>
                    </View>
                    <View style={styles.anonymousCopy}>
                      <Text style={styles.anonymousTitle}>Contribute anonymously</Text>
                      <Text style={styles.anonymousHint}>Your name will be visible only to the dream owner.</Text>
                    </View>
                  </Pressable>
                ) : null}
                <Text style={styles.label}>{formMode === "personalSavings" ? "Amount saved (₹)" : "Amount (₹)"}</Text>
                <TextInput value={amount} onChangeText={(value) => setAmount(value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1"))} keyboardType="decimal-pad" placeholder={`Up to ${money(remaining)}`} placeholderTextColor={colors.textMuted} style={styles.input} />
                {formMode === "upi" ? (
                  <Pressable accessibilityRole="button" onPress={() => void openUpiApp()} style={styles.secondaryButton}>
                    <Text style={styles.secondaryButtonText}>Open UPI app to pay</Text>
                  </Pressable>
                ) : null}
                {formMode === "upi" || formMode === "editUpi" || formMode === "editOffline" ? (
                  <>
                    <Text style={styles.label}>{formMode === "upi" || formMode === "editUpi" ? "Transaction reference / UTR" : "Transaction reference (optional)"}</Text>
                    <TextInput value={transactionReference} onChangeText={setTransactionReference} autoCapitalize="characters" maxLength={80} placeholder="Enter UTR or reference" placeholderTextColor={colors.textMuted} style={styles.input} />
                  </>
                ) : null}
                <Text style={styles.label}>Message (optional)</Text>
                <TextInput value={message} onChangeText={setMessage} maxLength={300} multiline placeholder="Add a note" placeholderTextColor={colors.textMuted} style={[styles.input, styles.multiline]} textAlignVertical="top" />
                {!dream.showSupporterMessages && !dream.isOwner
                  ? <Text style={styles.privacyHint}>Only the dream owner will see your message.</Text>
                  : null}
                {formError ? <View accessibilityRole="alert" style={styles.errorCard}><Text style={styles.errorText}>{formError}</Text></View> : null}
                {formMode === "upi" ? <Text style={styles.disclaimer}>{DISCLAIMER}</Text> : null}
                <View style={styles.formActions}>
                  <Pressable accessibilityRole="button" onPress={resetForm} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable>
                  <Pressable accessibilityRole="button" disabled={submitting} onPress={() => void submitContribution()} style={[styles.saveButton, submitting && styles.disabled]}>
                    {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveButtonText}>{formMode === "personalSavings" ? "Add my savings" : formMode === "upi" ? "Submit as pending" : "Save changes"}</Text>}
                  </Pressable>
                </View>
              </View>
            ) : null}
            {!dream.isOwner ? <Text style={styles.disclaimer}>{DISCLAIMER}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={() => void shareDream()} style={styles.shareButton}>
            <Text style={styles.shareButtonText}>↗  Share this dream</Text>
          </Pressable>
        </View>

        <View style={styles.contributionHeading}>
          <Text style={styles.cardTitle}>Contribution history</Text>
          <Text style={styles.count}>{dream.contributions.length}</Text>
        </View>
        {dream.contributions.length ? dream.contributions.map((contribution) => (
          <View key={contribution.id} style={styles.contributionCard}>
            {contribution.avatarUrl ? (
              <Image source={{ uri: contribution.avatarUrl }} style={styles.contributionAvatar} />
            ) : (
              <View style={styles.contributionIcon}>
                <Text style={styles.contributionIconText}>{initials(contribution.contributorName)}</Text>
              </View>
            )}
            <View style={styles.contributionCopy}>
              <View style={styles.contributionHeadingRow}>
                <Text style={styles.contributor}>{contribution.contributorName}</Text>
                {contribution.amount !== null ? <Text style={styles.contributionAmount}>{money(contribution.amount)}</Text> : null}
              </View>
              <Text style={styles.contributionMeta}>{contribution.type === "OFFLINE" ? "Offline" : contribution.type === "PERSONAL_SAVING" ? "Personal savings" : contribution.type === "UPI" ? "UPI" : "Contribution"} · {contribution.status.toLowerCase()} · {dateLabel(contribution.createdAt)}</Text>
              {contribution.message ? <Text style={styles.contributionMessage}>{contribution.message}</Text> : null}
              {dream.isOwner && contribution.transactionReference ? <Text style={styles.reference}>Reference: {contribution.transactionReference}</Text> : null}
              {dream.isOwner && contribution.status === "PENDING" ? (
                <View style={styles.reviewActions}>
                  <Pressable accessibilityRole="button" disabled={reviewingId === contribution.id} onPress={() => void reviewContribution(contribution.id, "CONFIRMED")} style={styles.confirmButton}>
                    <Text style={styles.reviewButtonText}>{reviewingId === contribution.id ? "Saving…" : "Confirm"}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={reviewingId === contribution.id} onPress={() => void reviewContribution(contribution.id, "REJECTED")} style={styles.rejectButton}>
                    <Text style={styles.rejectButtonText}>Reject</Text>
                  </Pressable>
                </View>
              ) : null}
              {dream.isOwner && ["UPI", "OFFLINE"].includes(contribution.type)
                  && ["PENDING", "CONFIRMED"].includes(contribution.status) ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openForm(contribution.type === "UPI" ? "editUpi" : "editOffline", contribution)}
                  style={styles.editLink}
                >
                  <Text style={styles.secondaryButtonText}>Edit contribution</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )) : (
          <View style={styles.emptyContributions}><Text style={styles.emptyText}>No contributions yet. Be the first to cheer this dream on.</Text></View>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/dream/history/${dream.shareCode}`)}
          style={styles.historyButton}
        >
          <Text style={styles.historyButtonText}>View full contribution history →</Text>
        </Pressable>
        {accessToken ? (
          <Pressable accessibilityRole="button" onPress={() => router.push("/dreams")} style={styles.manageLink}>
            <Text style={styles.manageLinkText}>Manage my dreams →</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function BackButton({ onPress }: { onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onPress} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  topbar: { minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 30, lineHeight: 34, marginTop: -4 },
  spacer: { width: 40 },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingBottom: spacing.xxl },
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.xl },
  stateText: { color: colors.textMuted, fontSize: 13, textAlign: "center" },
  errorTitle: { color: colors.text, fontSize: 20, fontWeight: "900" },
  dreamCard: { borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.md, ...shadows.card },
  heroImage: { width: "100%", height: 190, borderRadius: radii.lg, backgroundColor: colors.purpleSoft, marginBottom: spacing.md },
  heroPlaceholder: { width: "100%", height: 140, borderRadius: radii.lg, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  heroPlaceholderText: { color: colors.purple, fontSize: 54 },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 0.9 },
  title: { color: colors.text, fontSize: 26, lineHeight: 32, fontWeight: "900", marginTop: spacing.xs },
  description: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.xs },
  targetDate: { color: colors.purple, fontSize: 11, fontWeight: "800", marginTop: spacing.sm },
  progressNumbers: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: spacing.lg },
  collected: { color: colors.purple, fontSize: 24, fontWeight: "900" },
  target: { color: colors.textMuted, fontSize: 12 },
  fundingBreakdown: { color: colors.textMuted, fontSize: 10, marginTop: spacing.xxs },
  progressTrack: { height: 9, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, overflow: "hidden", marginTop: spacing.sm },
  progressFill: { height: "100%", borderRadius: radii.pill, backgroundColor: colors.purple },
  progressLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.xs },
  progressPercent: { color: colors.purple, fontSize: 10, fontWeight: "900" },
  remaining: { color: colors.textMuted, fontSize: 10 },
  privateProgress: { borderRadius: radii.md, backgroundColor: colors.purpleSoft, padding: spacing.md, marginTop: spacing.md, gap: spacing.xxs },
  privateProgressTitle: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  milestoneCard: { alignItems: "center", borderRadius: radii.lg, backgroundColor: colors.yellowSoft, borderWidth: 1, borderColor: colors.purpleTint, padding: spacing.md, marginTop: spacing.md, ...shadows.card },
  milestoneSparkle: { color: colors.purple, fontSize: 19 },
  milestoneTitle: { color: colors.purpleDeep, fontSize: 13, fontWeight: "900", textAlign: "center", marginTop: spacing.xs },
  milestoneSubtitle: { color: colors.textMuted, fontSize: 10, textAlign: "center", marginTop: spacing.xxs },
  shareButton: { minHeight: 44, alignItems: "center", justifyContent: "center", backgroundColor: colors.purpleSoft, borderRadius: radii.pill, marginTop: spacing.md },
  shareButtonText: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  ownerContributionPanel: { marginTop: spacing.md },
  ownerSavingsButton: { marginTop: 0 },
  contributePanel: { borderRadius: radii.lg, backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginTop: spacing.md },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "900" },
  cardSubtitle: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  upiId: { color: colors.purple, fontWeight: "900" },
  label: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800", marginTop: spacing.md, marginBottom: spacing.xs },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.cream, color: colors.text, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 13 },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  form: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.md },
  formTitle: { color: colors.text, fontSize: 14, fontWeight: "900" },
  recipient: { color: colors.purple, fontSize: 15, fontWeight: "900" },
  anonymousOption: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  anonymousCheck: { width: 20, height: 20, borderWidth: 1, borderColor: colors.purpleTint, borderRadius: radii.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  anonymousCheckSelected: { backgroundColor: colors.purple, borderColor: colors.purple },
  anonymousCheckText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  anonymousCopy: { flex: 1 },
  anonymousTitle: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  anonymousHint: { color: colors.textMuted, fontSize: 9, marginTop: 2 },
  privacyHint: { color: colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: spacing.xs },
  contributeButton: { minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, marginTop: spacing.md },
  contributeButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  secondaryButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purpleSoft, marginTop: spacing.sm, paddingHorizontal: spacing.md },
  secondaryButtonText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "900" },
  disclaimer: { color: colors.textMuted, fontSize: 10, lineHeight: 15, marginTop: spacing.sm },
  errorCard: { backgroundColor: colors.errorBackground, borderRadius: radii.md, padding: spacing.sm, marginBottom: spacing.sm },
  errorText: { color: colors.error, fontSize: 11, fontWeight: "700" },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm, marginTop: spacing.md },
  cancelButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.md },
  cancelText: { color: colors.textMuted, fontSize: 12, fontWeight: "800" },
  saveButton: { minWidth: 140, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md },
  saveButtonText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  disabled: { opacity: 0.55 },
  contributionHeading: { flexDirection: "row", alignItems: "center", gap: spacing.xs, marginTop: spacing.lg, marginBottom: spacing.sm },
  count: { color: colors.purple, backgroundColor: colors.purpleSoft, minWidth: 23, textAlign: "center", borderRadius: radii.pill, paddingHorizontal: spacing.xs, fontSize: 10, fontWeight: "900" },
  contributionCard: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.xs },
  contributionAvatar: { width: 34, height: 34, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  contributionIcon: { width: 34, height: 34, borderRadius: radii.pill, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  contributionIconText: { color: colors.purple, fontSize: 18, fontWeight: "900" },
  contributionCopy: { flex: 1 },
  contributionHeadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  contributor: { color: colors.text, fontSize: 12, fontWeight: "900", flex: 1 },
  contributionAmount: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  contributionMeta: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  contributionMessage: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  reference: { color: colors.text, fontSize: 10, marginTop: spacing.xs },
  reviewActions: { flexDirection: "row", gap: spacing.xs, marginTop: spacing.sm },
  confirmButton: { minHeight: 34, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.md },
  reviewButtonText: { color: colors.white, fontSize: 10, fontWeight: "900" },
  rejectButton: { minHeight: 34, borderRadius: radii.pill, backgroundColor: colors.errorBackground, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.md },
  rejectButtonText: { color: colors.error, fontSize: 10, fontWeight: "900" },
  editLink: { alignSelf: "flex-start", marginTop: spacing.sm },
  emptyContributions: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.md },
  emptyText: { color: colors.textMuted, fontSize: 11 },
  historyButton: { alignSelf: "center", minHeight: 40, justifyContent: "center", paddingHorizontal: spacing.md, marginTop: spacing.xs },
  historyButtonText: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  manageLink: { alignSelf: "center", padding: spacing.md, marginTop: spacing.sm },
  manageLinkText: { color: colors.purple, fontSize: 12, fontWeight: "900" }
});
