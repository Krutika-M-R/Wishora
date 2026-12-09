import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../components/BrandMark";
import DatePickerField from "../components/DatePickerField";
import { apiClient } from "../services/api-client";
import { isOccasionBannerImage, pickOccasionBanner } from "../utils/occasion-banner";
import { colors, radii, shadows, sizing, spacing } from "../theme/tokens";

type Visibility = "PUBLIC" | "CIRCLES" | "PEOPLE" | "ONLY_ME";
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
  visibility: Visibility;
  wishlistIds: string[];
};
type Wishlist = { id: string; title: string; itemCount: number; visibility: string };

const permissions = [
  ["INVITE_AND_CONNECTIONS", "Invite + connections"],
  ["ALL_CONNECTIONS", "All connections"],
  ["INVITE_OR_QR", "Invite / QR only"],
  ["SPECIFIC_GROUPS", "Specific groups"],
  ["ONLY_CHOSEN_PEOPLE", "Only chosen people"]
];
const visibilities: Array<[Visibility, string]> = [
  ["PUBLIC", "Public"], ["CIRCLES", "Circles"], ["PEOPLE", "People"], ["ONLY_ME", "Only me"]
];

export default function OccasionManage() {
  const router = useRouter();
  const { id, section } = useLocalSearchParams<{ id?: string; section?: string }>();
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [title, setTitle] = useState("");
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [onlineEvent, setOnlineEvent] = useState(false);
  const [message, setMessage] = useState("");
  const [joinPermission, setJoinPermission] = useState("INVITE_AND_CONNECTIONS");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>("PUBLIC");
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [pickingBanner, setPickingBanner] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError("Occasion not found.");
      return;
    }
    void Promise.all([
      apiClient<Occasion>(`/occasions/${id}`),
      apiClient<Wishlist[]>("/wishlists")
    ]).then(([occasionResponse, wishlistResponse]) => {
      const data = occasionResponse.data;
      if (!data) {
        setError("Occasion not found.");
        return;
      }
      setOccasion(data);
      setWishlists(wishlistResponse.data ?? []);
      setTitle(data.title);
      setBannerUrl(data.bannerUrl);
      setDate(data.occasionDate);
      setTime(data.occasionTime ?? "");
      setVenue(data.venue ?? "");
      setOnlineEvent(data.onlineEvent);
      setMessage(data.personalMessage ?? "");
      setJoinPermission(data.joinPermission);
      setApprovalRequired(data.approvalRequired);
      setVisibility(data.visibility);
      setWishlistIds(data.wishlistIds);
    }).catch((requestError) => {
      setError(requestError instanceof Error ? requestError.message : "Could not load this occasion.");
    });
  }, [id]);

  function toggleList(idValue: string) {
    setWishlistIds((current) => current.includes(idValue)
      ? current.filter((value) => value !== idValue)
      : [...current, idValue]);
  }

  async function chooseBanner() {
    setPickingBanner(true);
    try {
      const selectedBanner = await pickOccasionBanner();
      if (selectedBanner) setBannerUrl(selectedBanner);
    } finally {
      setPickingBanner(false);
    }
  }

  async function save() {
    if (!occasion) return;
    if (!title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("Add a title and choose a valid date.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiClient<Occasion>(`/occasions/${occasion.id}`, {
        method: "PUT",
        body: JSON.stringify({
          occasionType: occasion.occasionType,
          title: title.trim(),
          occasionDate: date,
          occasionTime: time || null,
          venue: venue.trim() || null,
          onlineEvent,
          personalMessage: message.trim() || null,
          bannerUrl,
          joinPermission,
          approvalRequired,
          visibility,
          wishlistIds
        })
      });
      Alert.alert("Occasion updated", "Your occasion details have been saved.", [
        { text: "Done", onPress: () => router.replace("/(tabs)/occasions") }
      ]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your changes.");
    } finally {
      setBusy(false);
    }
  }

  if (!occasion && !error) {
    return <SafeAreaView style={styles.page} edges={["top"]}><Text style={styles.loading}>Loading occasion…</Text></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable>
        <BrandMark compact />
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>MANAGE OCCASION</Text>
        <Text style={styles.title}>{occasion?.title ?? "Occasion"}</Text>
        {error ? <View style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></View> : null}
        {occasion ? (
          <>
            <Card title="Occasion banner">
              {isOccasionBannerImage(bannerUrl) ? (
                <Image source={{ uri: bannerUrl! }} style={styles.bannerPreview} resizeMode="cover" />
              ) : (
                <View style={styles.bannerPlaceholder}><Text style={styles.bannerPlaceholderText}>{bannerUrl ? "Choose a gallery photo to replace this banner" : "No banner added"}</Text></View>
              )}
              <Text style={styles.hint}>Choose a photo from your gallery, or leave this empty.</Text>
              <View style={styles.bannerActions}>
                <Pressable accessibilityRole="button" disabled={pickingBanner} onPress={() => void chooseBanner()} style={[styles.bannerButton, pickingBanner && styles.disabled]}>
                  <Text style={styles.bannerButtonText}>{pickingBanner ? "Opening gallery..." : isOccasionBannerImage(bannerUrl) ? "Change photo" : "Add photo"}</Text>
                </Pressable>
                {bannerUrl ? <Pressable accessibilityRole="button" onPress={() => setBannerUrl(null)} style={styles.bannerRemove}><Text style={styles.bannerRemoveText}>Remove</Text></Pressable> : null}
              </View>
            </Card>
            <Card title="Occasion details">
              <Field label="Title" value={title} onChangeText={setTitle} />
              <DatePickerField label="Date" value={date} onChange={setDate} />
              <Field label="Time (optional)" value={time} onChangeText={setTime} />
              <View style={styles.toggle}>
                <View style={styles.flex}><Text style={styles.label}>Online event</Text><Text style={styles.hint}>This is an online gathering</Text></View>
                <Switch value={onlineEvent} onValueChange={setOnlineEvent} trackColor={{ false: colors.border, true: colors.purpleTint }} thumbColor={onlineEvent ? colors.purple : colors.white} />
              </View>
              <Field label={onlineEvent ? "Event link or platform" : "Venue"} value={venue} onChangeText={setVenue} />
              <Field label="Personal message" value={message} onChangeText={setMessage} multiline />
            </Card>

            <Card title="Guest permissions">
              <Text style={styles.label}>Who can join or gift?</Text>
              <View style={styles.chipRow}>
                {permissions.map(([value, label]) => <Chip key={value} label={label} selected={joinPermission === value} onPress={() => setJoinPermission(value)} />)}
              </View>
              <Toggle label="Require approval for guests" value={approvalRequired} onChange={setApprovalRequired} />
              <Text style={[styles.label, styles.spaced]}>Occasion visibility</Text>
              <View style={styles.chipRow}>
                {visibilities.map(([value, label]) => <Chip key={value} label={label} selected={visibility === value} onPress={() => setVisibility(value)} />)}
              </View>
            </Card>

            <Card title="Add wishlists">
              <Text style={styles.hint}>Choose wishlists to include with this occasion. You can leave this empty.</Text>
              {wishlists.length === 0 ? <Text style={styles.empty}>You don’t have any wishlists yet.</Text> : wishlists.map((wishlist) => (
                <Pressable key={wishlist.id} onPress={() => toggleList(wishlist.id)} style={[styles.wishlist, wishlistIds.includes(wishlist.id) && styles.selected]}>
                  <Text style={styles.heart}>♡</Text>
                  <View style={styles.flex}>
                    <Text style={styles.wishlistTitle}>{wishlist.title}</Text>
                    <Text style={styles.hint}>{wishlist.itemCount} {wishlist.itemCount === 1 ? "item" : "items"}</Text>
                  </View>
                  <Text style={styles.check}>{wishlistIds.includes(wishlist.id) ? "✓" : "○"}</Text>
                </Pressable>
              ))}
              {section === "wishlists" ? <Text style={styles.focusNote}>Select wishlists, then save your occasion.</Text> : null}
            </Card>
          </>
        ) : null}
      </ScrollView>
      {occasion ? (
        <View style={styles.footer}>
          <Pressable disabled={busy} onPress={() => void save()} style={[styles.saveButton, busy && styles.disabled]}>
            <Text style={styles.saveText}>{busy ? "Saving..." : "Save changes"}</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.card}><Text style={styles.cardTitle}>{title}</Text>{children}</View>;
}

function Field({ label, value, onChangeText, multiline = false }: { label: string; value: string; onChangeText: (value: string) => void; multiline?: boolean }) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} style={[styles.input, multiline && styles.multiline]} multiline={multiline} placeholderTextColor={colors.textMuted} /></View>;
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}><Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text></Pressable>;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={styles.toggle}><Text style={styles.label}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.purpleTint }} thumbColor={value ? colors.purple : colors.white} /></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  header: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  back: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 28, lineHeight: 32, marginTop: -3 },
  headerSpacer: { width: 40 },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  title: { color: colors.text, fontSize: 28, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.md },
  loading: { color: colors.textMuted, textAlign: "center", marginTop: spacing.xl },
  errorCard: { backgroundColor: colors.errorBackground, padding: spacing.md, borderRadius: radii.md, marginBottom: spacing.md },
  errorText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  card: { backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "900", marginBottom: spacing.md },
  bannerPreview: { width: "100%", height: 170, borderRadius: radii.md, marginBottom: spacing.sm },
  bannerPlaceholder: { height: 170, borderRadius: radii.md, backgroundColor: colors.purpleTint, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  bannerPlaceholderText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "800" },
  bannerActions: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.sm },
  bannerButton: { alignSelf: "flex-start", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  bannerButtonText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  bannerRemove: { padding: spacing.sm },
  bannerRemoveText: { color: colors.error, fontSize: 12, fontWeight: "800" },
  field: { marginBottom: spacing.sm },
  label: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginBottom: spacing.xs },
  input: { minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream, paddingHorizontal: spacing.md, color: colors.text, fontSize: 14 },
  multiline: { minHeight: 82, paddingTop: spacing.sm, textAlignVertical: "top" },
  toggle: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
  hint: { color: colors.textMuted, fontSize: 11 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, backgroundColor: colors.white, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs },
  chipSelected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  chipText: { color: colors.textMuted, fontSize: 11, fontWeight: "800" },
  chipTextSelected: { color: colors.purpleDeep },
  spaced: { marginTop: spacing.md },
  wishlist: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.sm, marginTop: spacing.sm },
  selected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  heart: { color: colors.purple, fontSize: 24, fontWeight: "900" },
  wishlistTitle: { color: colors.text, fontSize: 12, fontWeight: "900" },
  check: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  empty: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
  focusNote: { color: colors.purple, fontSize: 11, fontWeight: "700", marginTop: spacing.md },
  footer: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.cream },
  saveButton: { height: 52, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.purple },
  saveText: { color: colors.white, fontSize: 14, fontWeight: "900" },
  disabled: { opacity: 0.6 }
});
