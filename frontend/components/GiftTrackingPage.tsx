import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "./BrandMark";
import DatePickerField, { toIsoDate } from "./DatePickerField";
import { apiClient } from "../services/api-client";
import { pickGiftImage } from "../utils/gift-image";
import { colors, radii, shadows, sizing, spacing } from "../theme/tokens";

type GiftStatus = "PLANNED" | "PURCHASED" | "SENT" | "DELIVERED";
type GiftRecord = {
  id: string;
  giftName: string;
  imageUrl: string | null;
  senderName: string;
  senderAvatarUrl: string | null;
  recipientName: string;
  recipientAvatarUrl: string | null;
  occasion: string;
  giftDate: string;
  message: string | null;
  status: GiftStatus;
  receiptConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
};

type Props = { mode: "received" | "given" };

const statuses: Array<{ value: GiftStatus; label: string }> = [
  { value: "PLANNED", label: "Planned" },
  { value: "PURCHASED", label: "Purchased" },
  { value: "SENT", label: "Sent" },
  { value: "DELIVERED", label: "Delivered" }
];

function formatGiftDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

function statusLabel(status: GiftStatus) {
  return statuses.find((item) => item.value === status)?.label ?? status;
}

export default function GiftTrackingPage({ mode }: Props) {
  const router = useRouter();
  const isReceived = mode === "received";
  const [gifts, setGifts] = useState<GiftRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeGiftId, setActiveGiftId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [giftName, setGiftName] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [occasion, setOccasion] = useState("");
  const [giftDate, setGiftDate] = useState(toIsoDate(new Date()));
  const [message, setMessage] = useState("");

  const loadGifts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const path = isReceived ? "/gifts/records/received" : "/gifts/records/given";
      const response = await apiClient<GiftRecord[]>(path);
      if (!response.data) throw new Error("The gift list response was empty.");
      setGifts(response.data);
      setLoadFailed(false);
    } catch (requestError) {
      setLoadFailed(true);
      setError(requestError instanceof Error ? requestError.message : "Could not load your gifts.");
    } finally {
      setLoading(false);
    }
  }, [isReceived]);

  useEffect(() => {
    void loadGifts();
  }, [loadGifts]);

  async function addGift() {
    Keyboard.dismiss();
    if (!recipientEmail.trim() || !giftName.trim() || !occasion.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(giftDate)) {
      setError("Enter the recipient’s account email, gift name, occasion, and a valid date.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await apiClient<GiftRecord>("/gifts/records", {
        method: "POST",
        body: JSON.stringify({
          recipientEmail: recipientEmail.trim(),
          giftName: giftName.trim(),
          imageUrl,
          occasion: occasion.trim(),
          giftDate,
          message: message.trim() || null
        })
      });
      if (!response.data) throw new Error("The gift could not be saved.");
      setGifts((current) => [response.data!, ...current]);
      setRecipientEmail("");
      setGiftName("");
      setImageUrl(null);
      setOccasion("");
      setGiftDate(toIsoDate(new Date()));
      setMessage("");
      setShowCreate(false);
      setNotice("Gift added to Gifts Given.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save this gift.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(giftId: string, status: GiftStatus) {
    setActiveGiftId(giftId);
    setError("");
    setNotice("");
    try {
      const response = await apiClient<GiftRecord>(`/gifts/records/${encodeURIComponent(giftId)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      if (!response.data) throw new Error("The gift status could not be updated.");
      setGifts((current) => current.map((gift) => gift.id === giftId ? response.data! : gift));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update the gift status.");
    } finally {
      setActiveGiftId(null);
    }
  }

  async function submitReceiptConfirmation(giftId: string) {
    setActiveGiftId(giftId);
    setError("");
    setNotice("");
    try {
      const response = await apiClient<GiftRecord>(`/gifts/records/${encodeURIComponent(giftId)}/confirm`, {
        method: "POST"
      });
      if (!response.data) throw new Error("Gift receipt could not be confirmed.");
      setGifts((current) => current.map((gift) => gift.id === giftId ? response.data! : gift));
      setNotice("Gift receipt confirmed. Thank you!");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not confirm gift receipt.");
    } finally {
      setActiveGiftId(null);
    }
  }

  async function chooseImage() {
    const selectedImage = await pickGiftImage();
    if (selectedImage) setImageUrl(selectedImage);
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to home" onPress={() => router.replace("/(tabs)")} style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <BrandMark compact />
          <View style={styles.headerSpacer} />
        </View>

        <Text style={styles.eyebrow}>GIFTING</Text>
        <Text style={styles.title}>{isReceived ? "Gifts received" : "Gifts given"}</Text>
        <Text style={styles.subtitle}>
          {isReceived ? "Keep track of thoughtful gifts and let senders know when they arrive." : "Follow every gift from the first thought to delivery."}
        </Text>

        <View style={styles.navigation}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isReceived }}
            onPress={() => router.replace("/gifts/received")}
            style={[styles.navButton, isReceived && styles.navButtonSelected]}
          >
            <Text style={[styles.navText, isReceived && styles.navTextSelected]}>Received</Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: !isReceived }}
            onPress={() => router.replace("/gifts/given")}
            style={[styles.navButton, !isReceived && styles.navButtonSelected]}
          >
            <Text style={[styles.navText, !isReceived && styles.navTextSelected]}>Given</Text>
          </Pressable>
        </View>

        {!isReceived ? (
          <Pressable accessibilityRole="button" onPress={() => setShowCreate((current) => !current)} style={styles.addGiftButton}>
            <Text style={styles.addGiftButtonText}>{showCreate ? "Close gift form" : "＋  Add a gift"}</Text>
          </Pressable>
        ) : null}

        {error ? <View accessibilityRole="alert" style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></View> : null}
        {notice ? <View accessibilityRole="status" style={styles.noticeCard}><Text style={styles.noticeText}>{notice}</Text></View> : null}

        {!isReceived && showCreate ? (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Add a gift you’re giving</Text>
            <Text style={styles.formHint}>The recipient must have an active Wishora account. We’ll show them the gift so they can confirm when it arrives.</Text>
            <TextInput
              value={recipientEmail}
              onChangeText={setRecipientEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              maxLength={254}
              placeholder="Recipient’s Wishora email"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              accessibilityLabel="Recipient email"
            />
            <TextInput
              value={giftName}
              onChangeText={setGiftName}
              maxLength={160}
              placeholder="Gift name"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              accessibilityLabel="Gift name"
            />
            <TextInput
              value={occasion}
              onChangeText={setOccasion}
              maxLength={120}
              placeholder="Occasion (for example, Birthday)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              accessibilityLabel="Gift occasion"
            />
            <DatePickerField label="Gift date" value={giftDate} onChange={setGiftDate} />
            <TextInput
              value={message}
              onChangeText={setMessage}
              maxLength={500}
              multiline
              placeholder="Personal message (optional)"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, styles.messageInput]}
              accessibilityLabel="Personal message"
            />
            {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.formImage} resizeMode="cover" /> : null}
            <View style={styles.formActions}>
              <Pressable accessibilityRole="button" onPress={() => void chooseImage()} style={styles.photoButton}>
                <Text style={styles.photoButtonText}>{imageUrl ? "Change gift photo" : "Add gift photo"}</Text>
              </Pressable>
              {imageUrl ? <Pressable accessibilityRole="button" onPress={() => setImageUrl(null)} style={styles.removePhotoButton}><Text style={styles.removePhotoText}>Remove</Text></Pressable> : null}
            </View>
            <Pressable accessibilityRole="button" disabled={saving} onPress={() => void addGift()} style={[styles.submitButton, saving && styles.disabled]}>
              <Text style={styles.submitButtonText}>{saving ? "Saving gift..." : "Save gift"}</Text>
            </Pressable>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loading}><ActivityIndicator color={colors.purple} /><Text style={styles.loadingText}>Loading gifts…</Text></View>
        ) : loadFailed ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Couldn’t load your gifts</Text>
            <Text style={styles.emptyText}>Check your connection and try again.</Text>
            <Pressable accessibilityRole="button" onPress={() => void loadGifts()} style={styles.emptyButton}>
              <Text style={styles.emptyButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : gifts.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>{isReceived ? "♡" : "↗"}</Text></View>
            <Text style={styles.emptyTitle}>{isReceived ? "No gifts received yet" : "No gifts given yet"}</Text>
            <Text style={styles.emptyText}>
              {isReceived
                ? "Gifts sent to your Wishora account will appear here. Confirm receipt when they arrive."
                : "Add a gift you’re sending to someone. You can update its status as it makes its way to them."}
            </Text>
            {!isReceived ? (
              <Pressable accessibilityRole="button" onPress={() => setShowCreate(true)} style={styles.emptyButton}>
                <Text style={styles.emptyButtonText}>Add your first gift</Text>
              </Pressable>
            ) : null}
          </View>
        ) : gifts.map((gift) => (
          <View key={gift.id} style={styles.giftCard}>
            <View style={styles.giftCardTop}>
              {gift.imageUrl ? (
                <Image source={{ uri: gift.imageUrl }} style={styles.giftImage} resizeMode="cover" />
              ) : (
                <View style={styles.giftImagePlaceholder}><Text style={styles.giftImageIcon}>♡</Text></View>
              )}
              <View style={styles.giftSummary}>
                <Text style={styles.giftName}>{gift.giftName}</Text>
                <Text style={styles.personLabel}>{isReceived ? "From" : "To"}</Text>
                <Text style={styles.personName}>{isReceived ? gift.senderName : gift.recipientName}</Text>
              </View>
              <View style={styles.statusBadge}><Text style={styles.statusBadgeText}>{statusLabel(gift.status)}</Text></View>
            </View>
            <View style={styles.giftDetails}>
              <Text style={styles.giftMeta}>For {gift.occasion}</Text>
              <Text style={styles.giftMeta}>{formatGiftDate(gift.giftDate)}</Text>
              {gift.message ? <Text style={styles.giftMessage}>“{gift.message}”</Text> : null}
            </View>
            {isReceived ? (
              gift.receiptConfirmed ? (
                <View style={styles.confirmed}><Text style={styles.confirmedText}>✓  Receipt confirmed</Text></View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  disabled={activeGiftId === gift.id}
                  onPress={() => void submitReceiptConfirmation(gift.id)}
                  style={[styles.confirmButton, activeGiftId === gift.id && styles.disabled]}
                >
                  <Text style={styles.confirmButtonText}>{activeGiftId === gift.id ? "Confirming..." : "Confirm receipt"}</Text>
                </Pressable>
              )
            ) : (
              <View style={styles.statusSection}>
                <Text style={styles.statusLabel}>Update status</Text>
                <View style={styles.statusOptions}>
                  {statuses.map((status) => (
                    <Pressable
                      key={status.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: gift.status === status.value, disabled: gift.receiptConfirmed || activeGiftId === gift.id }}
                      disabled={gift.receiptConfirmed || activeGiftId === gift.id}
                      onPress={() => void updateStatus(gift.id, status.value)}
                      style={[styles.statusOption, gift.status === status.value && styles.statusOptionSelected, (gift.receiptConfirmed || activeGiftId === gift.id) && styles.disabled]}
                    >
                      <Text style={[styles.statusOptionText, gift.status === status.value && styles.statusOptionTextSelected]}>{status.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 28, lineHeight: 32, marginTop: -3 },
  headerSpacer: { width: 40 },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: "900", marginTop: spacing.xs },
  subtitle: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.xs, marginBottom: spacing.md },
  navigation: { flexDirection: "row", backgroundColor: colors.purpleSoft, borderRadius: radii.pill, padding: 4, marginBottom: spacing.md },
  navButton: { flex: 1, minHeight: 42, borderRadius: radii.pill, alignItems: "center", justifyContent: "center" },
  navButtonSelected: { backgroundColor: colors.purple },
  navText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "800" },
  navTextSelected: { color: colors.white },
  addGiftButton: { minHeight: 48, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  addGiftButtonText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  errorCard: { backgroundColor: colors.errorBackground, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  noticeCard: { backgroundColor: colors.purpleSoft, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md },
  noticeText: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800" },
  formCard: { backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  formTitle: { color: colors.text, fontSize: 18, fontWeight: "900" },
  formHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: spacing.xs, marginBottom: spacing.md },
  input: { minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream, paddingHorizontal: spacing.md, color: colors.text, fontSize: 13, marginBottom: spacing.sm },
  messageInput: { minHeight: 84, paddingTop: spacing.md, textAlignVertical: "top" },
  formImage: { width: 108, height: 108, borderRadius: radii.md, marginBottom: spacing.sm },
  formActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  photoButton: { minHeight: 40, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.md, justifyContent: "center" },
  photoButtonText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  removePhotoButton: { padding: spacing.sm },
  removePhotoText: { color: colors.error, fontSize: 11, fontWeight: "800" },
  submitButton: { minHeight: 48, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center" },
  submitButtonText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  disabled: { opacity: 0.55 },
  loading: { minHeight: 150, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  loadingText: { color: colors.textMuted, fontSize: 12 },
  emptyCard: { alignItems: "center", backgroundColor: colors.white, borderRadius: radii.xl, padding: spacing.xl, marginTop: spacing.sm, ...shadows.card },
  emptyIcon: { width: 64, height: 64, borderRadius: radii.pill, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  emptyIconText: { color: colors.purple, fontSize: 30, fontWeight: "900" },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: "900", textAlign: "center" },
  emptyText: { maxWidth: 420, color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: spacing.xs },
  emptyButton: { minHeight: 44, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg, marginTop: spacing.md },
  emptyButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  giftCard: { backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  giftCardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  giftImage: { width: 76, height: 76, borderRadius: radii.md, backgroundColor: colors.purpleSoft },
  giftImagePlaceholder: { width: 76, height: 76, borderRadius: radii.md, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  giftImageIcon: { color: colors.purple, fontSize: 30, fontWeight: "900" },
  giftSummary: { flex: 1, minWidth: 0 },
  giftName: { color: colors.text, fontSize: 16, fontWeight: "900" },
  personLabel: { color: colors.textMuted, fontSize: 10, marginTop: spacing.xs },
  personName: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginTop: 2 },
  statusBadge: { backgroundColor: colors.purpleSoft, borderRadius: radii.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  statusBadgeText: { color: colors.purpleDeep, fontSize: 9, fontWeight: "900" },
  giftDetails: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.sm },
  giftMeta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  giftMessage: { color: colors.text, fontSize: 13, lineHeight: 19, fontStyle: "italic", marginTop: spacing.sm },
  confirmButton: { minHeight: 44, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", marginTop: spacing.md },
  confirmButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  confirmed: { minHeight: 40, justifyContent: "center", marginTop: spacing.sm },
  confirmedText: { color: colors.success, fontSize: 12, fontWeight: "900" },
  statusSection: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.sm },
  statusLabel: { color: colors.purpleDeep, fontSize: 11, fontWeight: "900", marginBottom: spacing.xs },
  statusOptions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  statusOption: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  statusOptionSelected: { borderColor: colors.purple, backgroundColor: colors.purple },
  statusOptionText: { color: colors.textMuted, fontSize: 10, fontWeight: "800" },
  statusOptionTextSelected: { color: colors.white }
});
