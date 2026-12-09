import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Keyboard,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../components/BrandMark";
import DatePickerField, { toIsoDate } from "../components/DatePickerField";
import { apiClient } from "../services/api-client";
import { pickOccasionBanner } from "../utils/occasion-banner";
import { colors, radii, shadows, sizing, spacing, typography } from "../theme/tokens";

type Visibility = "PUBLIC" | "CIRCLES" | "PEOPLE" | "ONLY_ME";
type Wishlist = { id: string; title: string; itemCount: number; visibility: string };

const occasionOptions = [
  ["Birthday", "🎂"], ["Wedding", "💍"], ["Anniversary", "♡"], ["Engagement", "✦"],
  ["Baby Shower", "✺"], ["Housewarming", "⌂"], ["Graduation", "🎓"], ["Farewell", "↗"],
  ["Festival", "☀"], ["Corporate", "▦"], ["Just Because", "✿"], ["Custom", "＋"]
] as const;

const titleSuggestions: Record<string, string[]> = {
  Birthday: ["My Birthday", "Birthday Celebration"],
  Wedding: ["Our Wedding", "Wedding Celebration"],
  Anniversary: ["Our Anniversary", "Celebration of Us"],
  Engagement: ["Our Engagement", "Engagement Celebration"],
  "Baby Shower": ["Baby Shower", "Welcome Baby"],
  Housewarming: ["Housewarming", "New Home Celebration"],
  Graduation: ["Graduation Day", "Proud Graduate"],
  Farewell: ["Farewell", "New Beginnings"],
  Festival: ["Festival Gathering", "Our Celebration"],
  Corporate: ["Team Celebration", "Company Event"],
  "Just Because": ["A Little Celebration", "Just Because"],
  Custom: ["My Special Occasion"]
};

const permissionOptions = [
  ["INVITE_AND_CONNECTIONS", "Invite + connections"],
  ["ALL_CONNECTIONS", "All connections"],
  ["INVITE_OR_QR", "Invite / QR only"],
  ["SPECIFIC_GROUPS", "Specific groups"],
  ["ONLY_CHOSEN_PEOPLE", "Only chosen people"]
] as const;

const visibilities: Array<[Visibility, string]> = [
  ["PUBLIC", "Public"], ["CIRCLES", "Circles"], ["PEOPLE", "People"], ["ONLY_ME", "Only me"]
];

export default function OccasionCreate() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 620;

  const [step, setStep] = useState(1);
  const [occasionType, setOccasionType] = useState("");
  const [customType, setCustomType] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [pickingBanner, setPickingBanner] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [onlineEvent, setOnlineEvent] = useState(false);
  const [message, setMessage] = useState("");
  const [permission, setPermission] = useState("INVITE_AND_CONNECTIONS");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [selectedWishlistIds, setSelectedWishlistIds] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<Visibility>("PUBLIC");
  const [newWishlistTitle, setNewWishlistTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ id: string; inviteCode: string; title: string } | null>(null);

  useEffect(() => {
    if (step !== 3) return;
    void apiClient<Wishlist[]>("/wishlists")
      .then((response) => setWishlists(response.data ?? []))
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Could not load wishlists."));
  }, [step]);

  const resolvedType = occasionType === "Custom" ? customType.trim() : occasionType;
  const stepOneValid = Boolean(resolvedType);
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : null;
  const parsedDateText = parsedDate && !Number.isNaN(parsedDate.getTime())
    ? `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, "0")}-${String(parsedDate.getDate()).padStart(2, "0")}`
    : "";
  const validCalendarDate = parsedDate !== null &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDateText === date &&
    parsedDate >= new Date(new Date().toDateString());
  const validTime = !time || /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const stepTwoValid = Boolean(title.trim() && validCalendarDate && validTime);

  function chooseType(type: string) {
    setOccasionType(type);
    setError("");
    if (type !== "Custom") setTitle(titleSuggestions[type]?.[0] ?? "");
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

  function continueToNextStep() {
    Keyboard.dismiss();
    if (step === 1 && !stepOneValid) {
      setError("Select an occasion type to continue.");
      return;
    }
    if (step === 2 && !stepTwoValid) {
      if (!title.trim()) {
        setError("Add a title for your occasion.");
      } else if (!validCalendarDate) {
        setError("Choose a valid date today or later.");
      } else {
        setError("Enter the optional time in 24-hour HH:mm format.");
      }
      return;
    }
    setError("");
    setStep((current) => current + 1);
  }

  function toggleWishlist(id: string) {
    setSelectedWishlistIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  }

  async function createNewWishlist() {
    if (!newWishlistTitle.trim()) {
      setError("Enter a name for the new wishlist.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await apiClient<{ id: string }>("/wishlists", {
        method: "POST",
        body: JSON.stringify({ title: newWishlistTitle.trim(), description: `For ${title.trim() || "my occasion"}`, visibility: "PRIVATE" })
      });
      if (response.data?.id) {
        setSelectedWishlistIds((current) => [...current, response.data!.id]);
        setWishlists((current) => [...current, { id: response.data!.id, title: newWishlistTitle.trim(), itemCount: 0, visibility: "PRIVATE" }]);
        setNewWishlistTitle("");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not create the wishlist.");
    } finally {
      setBusy(false);
    }
  }

  async function createOccasion() {
    if (!stepTwoValid) {
      setError("Enter an occasion title and choose a valid date.");
      setStep(2);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await apiClient<{ id: string; inviteCode: string; title: string }>("/occasions", {
        method: "POST",
        body: JSON.stringify({
          occasionType: resolvedType,
          title: title.trim(),
          occasionDate: date,
          occasionTime: time || null,
          venue: venue.trim() || null,
          onlineEvent,
          personalMessage: message.trim() || null,
          bannerUrl: bannerUrl || null,
          joinPermission: permission,
          approvalRequired,
          visibility,
          wishlistIds: selectedWishlistIds
        })
      });
      if (response.data) setResult(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save the occasion.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInviteLink() {
    if (!result) return;
    await Clipboard.setStringAsync(getInviteLink(result.inviteCode));
    Alert.alert("Invite link copied", "The occasion link is ready to share.");
  }

  async function shareInvite() {
    if (!result) return;
    await Share.share({
      title: result.title,
      message: `Join ${result.title} on Wishora: ${getInviteLink(result.inviteCode)}`
    });
  }

  if (result) {
    return (
      <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={styles.successScroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.successContent, compact && styles.successContentCompact]}>
            <View style={styles.successHero}>
              <View style={styles.successConfetti}><Text style={styles.successConfettiText}>✦</Text></View>
              <View style={styles.successIcon}><Text style={styles.successIconText}>🎉</Text></View>
              <Text style={styles.successEyebrow}>OCCASION CREATED</Text>
              <Text style={styles.successTitle}>{result.title}</Text>
              <Text style={styles.successSubtitle}>Your celebration is live. Share the invite or manage it anytime.</Text>
            </View>

            <View style={styles.linkCard}>
              <View style={styles.linkCopy}>
                <Text style={styles.linkLabel}>YOUR UNIQUE INVITE LINK</Text>
                <Text numberOfLines={1} style={styles.linkText}>{getInviteLink(result.inviteCode)}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Copy invite link"
                onPress={() => void copyInviteLink()}
                hitSlop={8}
                style={({ pressed }) => [styles.linkCopyButton, pressed && styles.successPressed]}
              >
                <Text style={styles.linkCopyIcon}>▢</Text>
              </Pressable>
            </View>

            <View style={styles.shareActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => void copyInviteLink()}
                style={({ pressed }) => [styles.copyAction, pressed && styles.successPressed]}
              >
                <Text style={styles.actionIcon}>▢</Text>
                <Text style={styles.copyActionText}>Copy link</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void shareInvite()}
                style={({ pressed }) => [styles.shareAction, pressed && styles.successPressed]}
              >
                <Text style={styles.actionIcon}>↗</Text>
                <Text style={styles.shareActionText}>Share now</Text>
              </Pressable>
            </View>

            <View style={styles.manageActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/occasion-detail", params: { id: result.id } })}
                style={({ pressed }) => [styles.manageAction, pressed && styles.successPressed]}
              >
                <Text style={styles.manageIcon}>✦</Text>
                <Text style={styles.manageText}>View occasion</Text>
                <Text style={styles.manageChevron}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/occasion-manage", params: { id: result.id } })}
                style={({ pressed }) => [styles.manageAction, pressed && styles.successPressed]}
              >
                <Text style={styles.manageIcon}>✎</Text>
                <Text style={styles.manageText}>Manage details</Text>
                <Text style={styles.manageChevron}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/occasion-manage", params: { id: result.id, section: "wishlists" } })}
                style={({ pressed }) => [styles.manageAction, pressed && styles.successPressed]}
              >
                <Text style={styles.manageIcon}>♡</Text>
                <Text style={styles.manageText}>Add wishlists</Text>
                <Text style={styles.manageChevron}>›</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/(tabs)")}
              style={({ pressed }) => [styles.doneButton, pressed && styles.successPressed]}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.topbar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => step === 1 ? router.back() : setStep(step - 1)} style={styles.backButton}>
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
        <BrandMark compact />
        <View style={styles.stepBadge}><Text style={styles.stepBadgeText}>STEP {step} OF 3</Text></View>
      </View>
      <View style={styles.progressTrack}>
        {[1, 2, 3].map((item) => <View key={item} style={item <= step ? styles.progressActive : styles.progressEmpty} />)}
      </View>

      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

      {step === 1 ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.heading}>
            <View style={styles.headingIcon}><Text style={styles.headingIconText}>✦</Text></View>
            <Text style={styles.eyebrow}>NEW OCCASION</Text>
            <Text style={styles.title}>What are you celebrating?</Text>
            <Text style={styles.subtitle}>Choose the moment you want to make special.</Text>
          </View>
          <Text style={styles.groupTitle}>Popular</Text>
          <View style={[styles.grid, compact && styles.gridCompact]}>
            {occasionOptions.slice(0, 6).map(([name, icon]) => (
              <OptionCard key={name} name={name} icon={icon} selected={occasionType === name} onPress={() => chooseType(name)} />
            ))}
          </View>
          <Text style={styles.groupTitle}>Other occasions</Text>
          <View style={[styles.grid, compact && styles.gridCompact]}>
            {occasionOptions.slice(6).map(([name, icon]) => (
              <OptionCard key={name} name={name} icon={icon} selected={occasionType === name} onPress={() => chooseType(name)} />
            ))}
          </View>
          {occasionType === "Custom" ? (
            <View style={styles.customCard}>
              <Text style={styles.fieldLabel}>Custom occasion name</Text>
              <TextInput value={customType} onChangeText={setCustomType} placeholder="For example, Promotion" placeholderTextColor={colors.textMuted} style={styles.input} />
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {step === 2 ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.stepTitle}>Set the details</Text>
          <Text style={styles.stepSubtitle}>Make it feel like your occasion.</Text>

          <View style={styles.bannerPicker}>
            {bannerUrl ? (
              <Image source={{ uri: bannerUrl }} style={styles.bannerPreview} resizeMode="cover" />
            ) : (
              <View style={styles.bannerPlaceholder}><Text style={styles.bannerPlaceholderText}>No banner selected</Text></View>
            )}
            <Text style={styles.fieldLabel}>Occasion banner (optional)</Text>
            <Text style={styles.fieldHint}>Choose a photo from your gallery. You can also add one later.</Text>
            <View style={styles.bannerActions}>
              <Pressable accessibilityRole="button" disabled={pickingBanner} onPress={() => void chooseBanner()} style={[styles.bannerButton, pickingBanner && styles.disabledButton]}>
                <Text style={styles.bannerButtonText}>{pickingBanner ? "Opening gallery..." : bannerUrl ? "Choose another photo" : "Choose from gallery"}</Text>
              </Pressable>
              {bannerUrl ? <Pressable accessibilityRole="button" onPress={() => setBannerUrl("")} style={styles.bannerRemove}><Text style={styles.bannerRemoveText}>Remove</Text></Pressable> : null}
            </View>
          </View>
          <Field label="Occasion title" value={title} onChangeText={(value) => { setTitle(value); setError(""); }} placeholder="What should people call it?" />
          {occasionType !== "Custom" ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionRow}>
              {(titleSuggestions[occasionType] ?? []).map((suggestion) => (
                <Pressable key={suggestion} onPress={() => setTitle(suggestion)} style={styles.suggestionChip}><Text style={styles.suggestionText}>{suggestion}</Text></Pressable>
              ))}
            </ScrollView>
          ) : null}
          <View style={styles.fieldRow}>
            <DatePickerField
              label="Occasion date"
              minimumDate={toIsoDate(new Date())}
              value={date}
              onChange={(value) => { setDate(value); setError(""); }}
            />
            <Field label="Time (optional)" value={time} onChangeText={(value) => { setTime(value); setError(""); }} placeholder="18:30" />
          </View>
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}><Text style={styles.fieldLabel}>Online event</Text><Text style={styles.fieldHint}>Invite guests to an online gathering</Text></View>
            <Switch value={onlineEvent} onValueChange={setOnlineEvent} trackColor={{ false: colors.border, true: colors.purpleTint }} thumbColor={onlineEvent ? colors.purple : colors.white} />
          </View>
          <Field label={onlineEvent ? "Event link or platform" : "Venue"} value={venue} onChangeText={setVenue} placeholder={onlineEvent ? "Meet link or platform" : "Event venue"} />
          <Field label="Personal message" value={message} onChangeText={setMessage} placeholder="Write a little note for your guests" multiline />

          <Text style={styles.fieldLabel}>Who can join or gift</Text>
          <View style={styles.permissionGrid}>
            {permissionOptions.map(([value, label]) => (
              <Choice key={value} label={label} selected={permission === value} onPress={() => setPermission(value)} />
            ))}
          </View>
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}><Text style={styles.fieldLabel}>Approval required</Text><Text style={styles.fieldHint}>Review people before they join</Text></View>
            <Switch value={approvalRequired} onValueChange={setApprovalRequired} trackColor={{ false: colors.border, true: colors.purpleTint }} thumbColor={approvalRequired ? colors.purple : colors.white} />
          </View>

        </ScrollView>
      ) : null}

      {step === 3 ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.stepTitle}>Set up wishlists</Text>
          <Text style={styles.stepSubtitle}>You can add occasion-specific gift ideas after creating the occasion.</Text>

          {wishlists.length > 0 ? (
            <>
              <Text style={styles.fieldLabel}>Your existing wishlists</Text>
              {wishlists.map((wishlist) => (
                <Pressable key={wishlist.id} onPress={() => toggleWishlist(wishlist.id)} style={[styles.wishlistRow, selectedWishlistIds.includes(wishlist.id) && styles.selectedBorder]}>
                  <View style={styles.wishlistIcon}><Text style={styles.wishlistIconText}>♡</Text></View>
                  <View style={styles.wishlistCopy}>
                    <Text style={styles.wishlistTitle}>{wishlist.title}</Text>
                    <Text style={styles.wishlistMeta}>{wishlist.itemCount} {wishlist.itemCount === 1 ? "item" : "items"} · {wishlist.visibility.toLowerCase()}</Text>
                  </View>
                  <View style={[styles.optionCheck, selectedWishlistIds.includes(wishlist.id) && styles.optionCheckSelected]}>
                    {selectedWishlistIds.includes(wishlist.id) ? <Text style={styles.optionCheckText}>✓</Text> : null}
                  </View>
                </Pressable>
              ))}
            </>
          ) : (
            <View style={styles.emptyWishlist}><Text style={styles.emptyWishlistText}>No wishlists yet. Create one below.</Text></View>
          )}

          <Text style={styles.fieldLabel}>Create a new wishlist</Text>
          <View style={styles.createWishlistRow}>
            <TextInput value={newWishlistTitle} onChangeText={setNewWishlistTitle} placeholder="Wishlist name" placeholderTextColor={colors.textMuted} style={[styles.input, styles.createWishlistInput]} />
            <Pressable disabled={busy} onPress={() => void createNewWishlist()} style={styles.createWishlistButton}><Text style={styles.createWishlistButtonText}>Create</Text></Pressable>
          </View>

          <Text style={styles.fieldLabel}>Who can see this occasion</Text>
          <View style={styles.visibilityRow}>
            {visibilities.map(([value, label]) => (
              <Choice key={value} label={label} selected={visibility === value} onPress={() => setVisibility(value)} />
            ))}
          </View>
        </ScrollView>
      ) : null}

      <View style={styles.footer}>
        {step < 3 ? (
          <Pressable
            accessibilityRole="button"
            onPress={continueToNextStep}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Continue</Text>
            <Text style={styles.primaryArrow}>→</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void createOccasion()} style={[styles.primaryButton, busy && styles.disabledButton]}>
            <Text style={styles.primaryButtonText}>{busy ? "Creating..." : "Create occasion"}</Text>
            <Text style={styles.primaryArrow}>→</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function getInviteLink(inviteCode: string) {
  return `wishora://invite/${inviteCode}`;
}

function OptionCard({ name, icon, selected, onPress }: { name: string; icon: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.optionCard, selected && styles.optionCardSelected]}>
      <View style={[styles.optionIcon, selected && styles.optionIconSelected]}><Text style={styles.optionIconText}>{icon}</Text></View>
      <Text style={[styles.optionTitle, selected && styles.optionTitleSelected]}>{name}</Text>
      <View style={[styles.optionCheck, selected && styles.optionCheckSelected]}>{selected ? <Text style={styles.optionCheckText}>✓</Text> : null}</View>
    </Pressable>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function Field(props: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput value={props.value} onChangeText={props.onChangeText} placeholder={props.placeholder} placeholderTextColor={colors.textMuted} multiline={props.multiline} style={[styles.input, props.multiline && styles.multiline]} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  topbar: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  backButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.white },
  backArrow: { color: colors.purple, fontSize: 30, lineHeight: 34, marginTop: -3, fontWeight: "700" },
  stepBadge: { minWidth: 82, height: 32, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  stepBadgeText: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  progressTrack: { height: 4, flexDirection: "row", gap: 4, marginHorizontal: spacing.lg, marginTop: spacing.sm },
  progressActive: { flex: 1, borderRadius: radii.pill, backgroundColor: colors.purple },
  progressEmpty: { flex: 1, borderRadius: radii.pill, backgroundColor: colors.border },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  heading: { marginBottom: spacing.lg },
  headingIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.yellow, marginBottom: spacing.sm },
  headingIconText: { color: colors.purple, fontSize: 22, fontWeight: "900" },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.1 },
  title: { maxWidth: 470, color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -0.8, marginTop: spacing.xxs },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  groupTitle: { color: colors.purpleDeep, fontSize: 15, fontWeight: "900", marginBottom: spacing.sm, marginTop: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  gridCompact: { flexDirection: "row" },
  optionCard: { width: "48%", minHeight: 112, borderRadius: radii.lg, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border, padding: spacing.md, ...shadows.card },
  optionCardSelected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  optionIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.cream },
  optionIconSelected: { backgroundColor: colors.yellow },
  optionIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  optionTitle: { color: colors.text, fontSize: 13, fontWeight: "900", marginTop: spacing.sm, paddingRight: 20 },
  optionTitleSelected: { color: colors.purpleDeep },
  optionCheck: { position: "absolute", right: spacing.md, top: spacing.md, width: 20, height: 20, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, borderWidth: 1.5, borderColor: colors.border },
  optionCheckSelected: { borderColor: colors.purple, backgroundColor: colors.purple },
  optionCheckText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  selectedBorder: { borderColor: colors.purple, borderWidth: 2 },
  customCard: { marginTop: spacing.md, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, ...shadows.card },
  fieldLabel: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginBottom: spacing.xs },
  field: { flex: 1, marginBottom: spacing.md },
  input: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, color: colors.text, fontSize: 14, paddingHorizontal: spacing.md },
  multiline: { minHeight: 88, paddingTop: spacing.sm, textAlignVertical: "top" },
  fieldRow: { flexDirection: "row", gap: spacing.sm },
  fieldHint: { color: colors.textMuted, fontSize: 11 },
  toggleRow: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: radii.md, backgroundColor: colors.white, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  toggleCopy: { flex: 1 },
  stepTitle: { color: colors.text, fontSize: 26, lineHeight: 32, fontWeight: "900", letterSpacing: -0.6 },
  stepSubtitle: { color: colors.textMuted, fontSize: 14, marginTop: spacing.xs, marginBottom: spacing.lg },
  bannerPicker: { borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, padding: spacing.sm, marginBottom: spacing.md },
  bannerPreview: { width: "100%", height: 150, borderRadius: radii.md, marginBottom: spacing.sm },
  bannerPlaceholder: { height: 150, borderRadius: radii.md, backgroundColor: colors.purpleTint, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  bannerPlaceholderText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "800" },
  bannerActions: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.sm },
  bannerButton: { alignSelf: "flex-start", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  bannerButtonText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  bannerRemove: { padding: spacing.sm },
  bannerRemoveText: { color: colors.error, fontSize: 12, fontWeight: "800" },
  suggestionRow: { gap: spacing.xs, paddingBottom: spacing.md },
  suggestionChip: { borderRadius: radii.pill, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  suggestionText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  permissionGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginBottom: spacing.md },
  categoryRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginBottom: spacing.md },
  choice: { alignSelf: "flex-start", borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.xs },
  choiceSelected: { borderColor: colors.purple, backgroundColor: colors.purpleSoft },
  choiceText: { color: colors.textMuted, fontSize: 11, fontWeight: "800" },
  choiceTextSelected: { color: colors.purpleDeep },
  wishlistRow: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, padding: spacing.sm, marginBottom: spacing.sm },
  wishlistIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.purpleTint },
  wishlistIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  wishlistCopy: { flex: 1 },
  wishlistTitle: { color: colors.text, fontSize: 13, fontWeight: "900" },
  wishlistMeta: { color: colors.textMuted, fontSize: 10, marginTop: 3, textTransform: "capitalize" },
  emptyWishlist: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.lg, marginBottom: spacing.md },
  emptyWishlistText: { color: colors.textMuted, fontSize: 12, textAlign: "center" },
  createWishlistRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg },
  createWishlistInput: { flex: 1 },
  createWishlistButton: { minWidth: 82, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.purple },
  createWishlistButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  visibilityRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.cream, borderTopWidth: 1, borderTopColor: colors.border },
  primaryButton: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  primaryButtonText: { color: colors.white, fontSize: 14, fontWeight: "900" },
  primaryArrow: { color: colors.yellow, fontSize: 22, fontWeight: "900" },
  disabledButton: { opacity: 0.42 },
  secondaryButton: { height: 52, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, borderWidth: 1, borderColor: colors.purple, backgroundColor: colors.white, marginBottom: spacing.sm },
  secondaryButtonText: { color: colors.purple, fontSize: 14, fontWeight: "900" },
  textButton: { height: 44, alignItems: "center", justifyContent: "center", marginBottom: spacing.xs },
  textButtonText: { color: colors.purple, fontSize: 13, fontWeight: "900" },
  errorBox: { marginHorizontal: spacing.lg, marginTop: spacing.sm, borderRadius: radii.md, backgroundColor: colors.errorBackground, padding: spacing.sm },
  errorText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  successScroll: { flexGrow: 1, justifyContent: "center", padding: spacing.md },
  successContent: { width: "100%", maxWidth: 500, alignSelf: "center", gap: spacing.sm, paddingVertical: spacing.md },
  successContentCompact: { paddingVertical: spacing.xs },
  successHero: { alignItems: "center", position: "relative", paddingBottom: spacing.xs },
  successConfetti: { position: "absolute", right: "17%", top: -4, width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.yellow },
  successConfettiText: { color: colors.purple, fontSize: 18, fontWeight: "900" },
  successIcon: { width: 66, height: 66, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purpleTint, marginBottom: spacing.sm },
  successIconText: { fontSize: 34 },
  successEyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1.2, textAlign: "center" },
  successTitle: { maxWidth: "100%", color: colors.text, fontSize: 26, lineHeight: 32, fontWeight: "900", textAlign: "center", marginTop: spacing.xxs },
  successSubtitle: { maxWidth: 370, alignSelf: "center", color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: spacing.xs },
  linkCard: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.purpleTint, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  linkCopy: { flex: 1, minWidth: 0 },
  linkLabel: { color: colors.purpleDeep, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  linkText: { color: colors.purpleDeep, fontSize: 12, fontWeight: "700", marginTop: spacing.xxs },
  linkCopyButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.white },
  linkCopyIcon: { color: colors.purple, fontSize: 22, fontWeight: "900" },
  shareActions: { flexDirection: "row", gap: spacing.sm },
  copyAction: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.purple },
  actionIcon: { color: colors.yellow, fontSize: 17, fontWeight: "900" },
  copyActionText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  shareAction: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.purple, borderRadius: radii.pill, backgroundColor: colors.white },
  shareActionText: { color: colors.purple, fontSize: 13, fontWeight: "900" },
  manageActions: { flexDirection: "row", gap: spacing.sm },
  manageAction: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.white },
  manageIcon: { color: colors.purple, fontSize: 16, fontWeight: "900" },
  manageText: { flex: 1, color: colors.purpleDeep, fontSize: 11, fontWeight: "800" },
  manageChevron: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  doneButton: { alignSelf: "center", minWidth: 120, minHeight: 42, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: radii.pill, backgroundColor: colors.yellow, marginTop: spacing.xxs },
  doneButtonText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "900" },
  successPressed: { opacity: 0.78, transform: [{ scale: 0.99 }] }
});
