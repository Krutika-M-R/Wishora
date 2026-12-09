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
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "./BrandMark";
import { apiClient } from "../services/api-client";
import { isOccasionBannerImage, pickOccasionBanner } from "../utils/occasion-banner";
import { colors, radii, shadows, sizing, spacing } from "../theme/tokens";

type OccasionGift = {
  id: string;
  name: string;
  source: "OWNER" | "GUEST";
  claimed: boolean;
  contributorName: string | null;
  message: string | null;
  createdAt: string;
  claimedAt: string | null;
};

type Occasion = {
  id: string;
  occasionType: string;
  title: string;
  occasionDate: string;
  occasionTime: string | null;
  venue: string | null;
  onlineEvent: boolean;
  personalMessage: string | null;
  bannerUrl: string | null;
  joinPermission: string;
  approvalRequired: boolean;
  visibility: string;
  inviteCode: string;
  gifts: OccasionGift[];
  giftCategories: string[];
  wishlistIds: string[];
};

type Props = {
  occasionId?: string;
  inviteCode?: string;
};

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

function bannerColor(bannerUrl: string | null) {
  if (bannerUrl?.includes("yellow")) return colors.yellow;
  if (bannerUrl?.includes("cream")) return colors.purpleTint;
  return colors.purple;
}

export default function OccasionGiftPage({ occasionId, inviteCode }: Props) {
  const router = useRouter();
  const isOwner = Boolean(occasionId);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [giftName, setGiftName] = useState("");
  const [customGiftName, setCustomGiftName] = useState("");
  const [contributorName, setContributorName] = useState("");
  const [message, setMessage] = useState("");
  const [selectedGift, setSelectedGift] = useState<OccasionGift | null>(null);
  const [addingCustomGift, setAddingCustomGift] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);

  const loadOccasion = useCallback(async () => {
    if (!occasionId && !inviteCode) {
      setError("This occasion link is invalid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const path = occasionId
        ? `/occasions/${encodeURIComponent(occasionId)}`
        : `/occasions/invite/${encodeURIComponent(inviteCode ?? "")}`;
      const response = await apiClient<Occasion>(path);
      if (!response.data) throw new Error("This occasion could not be found.");
      setOccasion(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load this occasion.");
    } finally {
      setLoading(false);
    }
  }, [occasionId, inviteCode]);

  useEffect(() => {
    void loadOccasion();
  }, [loadOccasion]);

  async function chooseBanner() {
    if (!occasion || !isOwner) return;
    const bannerUrl = await pickOccasionBanner();
    if (!bannerUrl) return;

    setSavingBanner(true);
    setError("");
    try {
      const response = await apiClient<Occasion>(`/occasions/${encodeURIComponent(occasion.id)}`, {
        method: "PUT",
        body: JSON.stringify({
          occasionType: occasion.occasionType,
          title: occasion.title,
          occasionDate: occasion.occasionDate,
          occasionTime: occasion.occasionTime,
          venue: occasion.venue,
          onlineEvent: occasion.onlineEvent,
          personalMessage: occasion.personalMessage,
          bannerUrl,
          joinPermission: occasion.joinPermission,
          approvalRequired: occasion.approvalRequired,
          visibility: occasion.visibility,
          giftCategories: occasion.giftCategories,
          wishlistIds: occasion.wishlistIds
        })
      });
      if (!response.data) throw new Error("The occasion banner could not be saved.");
      setOccasion(response.data);
      setNotice("Occasion banner saved.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save the occasion banner.");
    } finally {
      setSavingBanner(false);
    }
  }

  async function addGiftIdea() {
    if (!occasionId || !giftName.trim()) {
      setError("Enter a gift idea first.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await apiClient<OccasionGift>(`/occasions/${encodeURIComponent(occasionId)}/gifts`, {
        method: "POST",
        body: JSON.stringify({ name: giftName.trim() })
      });
      if (!response.data) throw new Error("The gift idea could not be added.");
      setGiftName("");
      await loadOccasion();
      setNotice("Gift idea added.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not add this gift idea.");
    } finally {
      setBusy(false);
    }
  }

  function removeGiftIdea(gift: OccasionGift) {
    if (!occasionId) return;
    Alert.alert("Remove gift idea?", `Remove "${gift.name}" from this occasion?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setBusy(true);
          setError("");
          void apiClient<void>(`/occasions/${encodeURIComponent(occasionId)}/gifts/${encodeURIComponent(gift.id)}`, {
            method: "DELETE"
          }).then(async () => {
            await loadOccasion();
          }).catch((requestError: unknown) => {
            setError(requestError instanceof Error ? requestError.message : "Could not remove this gift idea.");
          }).finally(() => setBusy(false));
        }
      }
    ]);
  }

  async function submitGuestGift() {
    if (!inviteCode || !contributorName.trim()) {
      setError("Enter your name to continue.");
      return;
    }
    if (addingCustomGift && !customGiftName.trim()) {
      setError("Enter the gift you are bringing.");
      return;
    }
    if (!addingCustomGift && !selectedGift) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const path = addingCustomGift
        ? `/occasions/invite/${encodeURIComponent(inviteCode)}/gifts/custom`
        : `/occasions/invite/${encodeURIComponent(inviteCode)}/gifts/${encodeURIComponent(selectedGift!.id)}/claim`;
      const body = addingCustomGift
        ? { name: customGiftName.trim(), contributorName: contributorName.trim(), message: message.trim() || null }
        : { contributorName: contributorName.trim(), message: message.trim() || null };
      const response = await apiClient<OccasionGift>(path, {
        method: "POST",
        body: JSON.stringify(body)
      });
      if (!response.data) throw new Error("Your gift could not be saved.");
      setSelectedGift(null);
      setAddingCustomGift(false);
      setCustomGiftName("");
      setContributorName("");
      setMessage("");
      await loadOccasion();
      setNotice("Your gift is now visible to the host and other guests.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your gift.");
    } finally {
      setBusy(false);
    }
  }

  async function shareInvite() {
    if (!occasion) return;
    const url = `wishora://invite/${occasion.inviteCode}`;
    try {
      await Share.share({ title: occasion.title, message: `Join ${occasion.title} on Wishora: ${url}` });
    } catch (shareError) {
      setError(shareError instanceof Error ? shareError.message : "Could not share this occasion.");
    }
  }

  async function copyInvite() {
    if (!occasion) return;
    try {
      await Clipboard.setStringAsync(`wishora://invite/${occasion.inviteCode}`);
      setNotice("Invite link copied.");
    } catch (copyError) {
      setError(copyError instanceof Error ? copyError.message : "Could not copy the invite link.");
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]}>
        <View style={styles.state}><ActivityIndicator color={colors.purple} /><Text style={styles.stateText}>Loading occasion…</Text></View>
      </SafeAreaView>
    );
  }

  if (!occasion) {
    return (
      <SafeAreaView style={styles.page} edges={["top"]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
          <BrandMark compact />
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.state}>
          <Text style={styles.title}>Occasion unavailable</Text>
          <Text style={styles.stateText}>{error || "This occasion could not be found."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <BrandMark compact />
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <View accessibilityRole="alert" style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></View> : null}
        {notice ? <View accessibilityRole="status" style={styles.noticeCard}><Text style={styles.noticeText}>{notice}</Text></View> : null}

        <View style={styles.eventCard}>
          {isOccasionBannerImage(occasion.bannerUrl) ? (
            <Image source={{ uri: occasion.bannerUrl! }} style={styles.bannerImage} resizeMode="cover" />
          ) : (
            <View style={[styles.banner, { backgroundColor: bannerColor(occasion.bannerUrl) }]}>
              <Text style={styles.bannerMark}>✦</Text>
              <Text style={styles.bannerType}>{occasion.occasionType}</Text>
            </View>
          )}
          <View style={styles.eventCopy}>
            <Text style={styles.eyebrow}>YOU’RE INVITED</Text>
            <Text style={styles.title}>{occasion.title}</Text>
            <Text style={styles.eventDetail}>◷  {formatDate(occasion.occasionDate)}{occasion.occasionTime ? ` · ${occasion.occasionTime}` : ""}</Text>
            {occasion.venue ? <Text style={styles.eventDetail}>⌖  {occasion.venue}</Text> : null}
            {occasion.onlineEvent ? <Text style={styles.eventDetail}>Online event</Text> : null}
            {occasion.personalMessage ? <Text style={styles.personalMessage}>{occasion.personalMessage}</Text> : null}
          </View>
          <View style={styles.eventActions}>
            {isOwner ? (
              <>
                <Pressable accessibilityRole="button" disabled={savingBanner} onPress={() => void chooseBanner()} style={[styles.outlineButton, savingBanner && styles.disabled]}>
                  <Text style={styles.outlineButtonText}>{savingBanner ? "Saving photo..." : isOccasionBannerImage(occasion.bannerUrl) ? "Change banner" : "Add banner"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/occasion-manage", params: { id: occasion.id } })} style={styles.outlineButton}>
                  <Text style={styles.outlineButtonText}>Manage details</Text>
                </Pressable>
              </>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => void shareInvite()} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Share invite</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void copyInvite()} style={styles.outlineButton}>
              <Text style={styles.outlineButtonText}>Copy link</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Gift ideas</Text>
            <Text style={styles.sectionSubtitle}>
              {isOwner ? "Add gifts you’d like guests to choose from." : "Choose an available gift or add something else you’re bringing."}
            </Text>
          </View>
          <Text style={styles.giftCount}>{occasion.gifts.length}</Text>
        </View>

        {isOwner ? (
          <View style={styles.addGiftCard}>
            <TextInput
              value={giftName}
              onChangeText={setGiftName}
              maxLength={160}
              placeholder="Gift idea"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              accessibilityLabel="Gift idea name"
            />
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => void addGiftIdea()} style={[styles.primaryButton, busy && styles.disabled]}>
              <Text style={styles.primaryButtonText}>{busy ? "Saving…" : "Add gift idea"}</Text>
            </Pressable>
          </View>
        ) : null}

        {occasion.gifts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{isOwner ? "No gift ideas yet" : "No gift ideas listed yet"}</Text>
            <Text style={styles.emptyText}>
              {isOwner ? "Add items guests can choose from." : "You can still let the host know what you’re bringing."}
            </Text>
          </View>
        ) : occasion.gifts.map((gift) => (
          <View key={gift.id} style={styles.giftCard}>
            <View style={styles.giftIcon}><Text style={styles.giftIconText}>{gift.claimed ? "✓" : "♡"}</Text></View>
            <View style={styles.giftCopy}>
              <Text style={styles.giftName}>{gift.name}</Text>
              {gift.claimed ? (
                <>
                  <Text style={styles.giftStatus}>{gift.source === "GUEST" ? "Gift added by" : "Claimed by"} {gift.contributorName}</Text>
                  {gift.message ? <Text style={styles.giftMessage}>{gift.message}</Text> : null}
                </>
              ) : (
                <Text style={styles.giftStatus}>Available</Text>
              )}
            </View>
            {!isOwner && !gift.claimed ? (
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
                setSelectedGift(gift);
                setAddingCustomGift(false);
                setError("");
                setNotice("");
              }} style={styles.claimButton}>
                <Text style={styles.claimButtonText}>I’ll bring this</Text>
              </Pressable>
            ) : null}
            {isOwner && !gift.claimed && gift.source === "OWNER" ? (
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => removeGiftIdea(gift)} style={styles.removeButton}>
                <Text style={styles.removeButtonText}>Remove</Text>
              </Pressable>
            ) : null}
          </View>
        ))}

        {!isOwner ? (
          <View style={styles.guestActions}>
            {!selectedGift && !addingCustomGift ? (
              <Pressable accessibilityRole="button" onPress={() => {
                setAddingCustomGift(true);
                setError("");
                setNotice("");
              }} style={styles.outlineButton}>
                <Text style={styles.outlineButtonText}>＋  I’m bringing a different gift</Text>
              </Pressable>
            ) : (
              <View style={styles.guestForm}>
                <Text style={styles.formTitle}>{selectedGift ? `Claim: ${selectedGift.name}` : "Add the gift you’re bringing"}</Text>
                {addingCustomGift ? (
                  <TextInput
                    value={customGiftName}
                    onChangeText={setCustomGiftName}
                    maxLength={160}
                    placeholder="What are you bringing?"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                ) : null}
                <TextInput
                  value={contributorName}
                  onChangeText={setContributorName}
                  maxLength={80}
                  placeholder="Your name"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  maxLength={300}
                  multiline
                  placeholder="Message (optional)"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.messageInput]}
                />
                <View style={styles.formActions}>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
                    setSelectedGift(null);
                    setAddingCustomGift(false);
                    setContributorName("");
                    setCustomGiftName("");
                    setMessage("");
                    setError("");
                  }} style={styles.cancelButton}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => void submitGuestGift()} style={[styles.primaryButton, busy && styles.disabled]}>
                    <Text style={styles.primaryButtonText}>{busy ? "Saving…" : "Confirm gift"}</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  header: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 28, lineHeight: 32, marginTop: -3 },
  headerSpacer: { width: 40 },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  eventCard: { overflow: "hidden", borderRadius: radii.xl, backgroundColor: colors.white, ...shadows.card },
  bannerImage: { width: "100%", height: 190 },
  banner: { minHeight: 150, alignItems: "center", justifyContent: "center", gap: spacing.xs },
  bannerMark: { color: colors.purpleDeep, fontSize: 44, fontWeight: "900" },
  bannerType: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase" },
  eventCopy: { padding: spacing.lg },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { color: colors.text, fontSize: 28, lineHeight: 34, fontWeight: "900", marginTop: spacing.xs },
  eventDetail: { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginTop: spacing.sm },
  personalMessage: { color: colors.text, fontSize: 13, lineHeight: 20, marginTop: spacing.md },
  eventActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  primaryButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  outlineButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.md },
  outlineButtonText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "900" },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xl, marginBottom: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: 20, fontWeight: "900" },
  sectionSubtitle: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  giftCount: { color: colors.purple, backgroundColor: colors.purpleSoft, minWidth: 28, textAlign: "center", borderRadius: radii.pill, paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs, fontSize: 11, fontWeight: "900" },
  addGiftCard: { flexDirection: "row", alignItems: "center", gap: spacing.xs, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  input: { flex: 1, minHeight: 44, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream, paddingHorizontal: spacing.md, color: colors.text, fontSize: 13 },
  giftCard: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.xs },
  giftIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.yellowSoft },
  giftIconText: { color: colors.purple, fontSize: 19, fontWeight: "900" },
  giftCopy: { flex: 1 },
  giftName: { color: colors.text, fontSize: 13, fontWeight: "900" },
  giftStatus: { color: colors.purple, fontSize: 10, fontWeight: "800", marginTop: 3 },
  giftMessage: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  claimButton: { minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.sm },
  claimButtonText: { color: colors.white, fontSize: 10, fontWeight: "900" },
  removeButton: { padding: spacing.xs },
  removeButtonText: { color: colors.error, fontSize: 10, fontWeight: "900" },
  guestActions: { marginTop: spacing.md },
  guestForm: { gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md },
  formTitle: { color: colors.text, fontSize: 14, fontWeight: "900", marginBottom: spacing.xs },
  messageInput: { minHeight: 72, paddingTop: spacing.sm, textAlignVertical: "top" },
  formActions: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  cancelButton: { minHeight: 42, justifyContent: "center", paddingHorizontal: spacing.md },
  cancelText: { color: colors.textMuted, fontSize: 11, fontWeight: "800" },
  emptyCard: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg },
  emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "900" },
  emptyText: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
  errorCard: { borderRadius: radii.md, backgroundColor: colors.errorBackground, padding: spacing.md, marginBottom: spacing.sm },
  errorText: { color: colors.error, fontSize: 11, fontWeight: "700" },
  noticeCard: { borderRadius: radii.md, backgroundColor: colors.purpleSoft, padding: spacing.md, marginBottom: spacing.sm },
  noticeText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  state: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm },
  stateText: { color: colors.textMuted, fontSize: 12, textAlign: "center" },
  disabled: { opacity: 0.6 }
});
