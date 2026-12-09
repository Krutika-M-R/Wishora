import { useRouter } from "expo-router";
import * as ExpoLinking from "expo-linking";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import DatePickerField, { toIsoDate } from "../../components/DatePickerField";
import { apiClient } from "../../services/api-client";
import { useAuthStore } from "../../stores/auth-store";
import { colors, radii, shadows, sizing, spacing } from "../../theme/tokens";

type ProfileData = {
  profileId: string;
  username: string;
  email: string;
  dateOfBirth: string | null;
  gender: string | null;
  location: string | null;
  bio: string | null;
  avatarUrl: string | null;
};

type ProfileDraft = {
  username: string;
  dateOfBirth: string;
  gender: string;
  location: string;
  bio: string;
  avatarUrl: string | null;
};

const emptyDraft: ProfileDraft = {
  username: "",
  dateOfBirth: "",
  gender: "",
  location: "",
  bio: "",
  avatarUrl: null
};

const genderOptions = ["Woman", "Man", "Non-binary", "Prefer not to say", "Self-describe"];

export default function Profile() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 620;
  const email = useAuthStore((state) => state.email);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft);
  const [profileEmail, setProfileEmail] = useState(email ?? "");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [savedProfile, setSavedProfile] = useState<ProfileData | null>(null);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoadingProfile(true);
    setError("");
    try {
      const response = await apiClient<ProfileData>("/profile");
      if (!response.data) throw new Error("The profile could not be loaded.");
      const profile = response.data;
      setDraft({
        username: profile.username ?? "",
        dateOfBirth: profile.dateOfBirth ?? "",
        gender: profile.gender ?? "",
        location: profile.location ?? "",
        bio: profile.bio ?? "",
        avatarUrl: profile.avatarUrl ?? null
      });
      setProfileEmail(profile.email);
      setSavedProfile(profile);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load your profile.");
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function confirmSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await clearSession();
      router.replace("/auth");
    } catch (requestError) {
      setSignOutError(requestError instanceof Error
        ? requestError.message
        : "Your saved sign-in session could not be cleared. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  async function contactByEmail() {
    if (!profileEmail) return;
    const url = `mailto:${profileEmail}`;
    try {
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Email unavailable", "No email app is available on this device.");
      }
    } catch {
      Alert.alert("Email unavailable", "Could not open an email app on this device.");
    }
  }

  async function chooseProfilePhoto() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Photo access needed", "Allow Wishora to access your photo library to choose a profile picture.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
        base64: true
      });
      if (result.canceled) return;
      const photo = result.assets[0];
      if (!photo.base64 || (photo.mimeType !== "image/jpeg" && photo.mimeType !== "image/png")) {
        Alert.alert("Photo not supported", "Choose a JPEG or PNG image and try again.");
        return;
      }
      const avatarUrl = `data:${photo.mimeType};base64,${photo.base64}`;
      if (avatarUrl.length > 1_000_000) {
        Alert.alert("Photo is too large", "Choose a smaller photo so it can be saved to your profile.");
        return;
      }
      setDraft((current) => ({ ...current, avatarUrl }));
      setSaved(false);
    } catch {
      Alert.alert("Photo unavailable", "Could not open your photo gallery. Please try again.");
    }
  }

  function updateDraft<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function saveProfile() {
    const birthDate = new Date(`${draft.dateOfBirth}T00:00:00.000Z`);
    if (!draft.username.trim()) {
      setError("Enter a username.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.dateOfBirth)
      || Number.isNaN(birthDate.getTime())
      || birthDate.toISOString().slice(0, 10) !== draft.dateOfBirth) {
      setError("Choose a valid date of birth.");
      return;
    }
    if (!draft.location.trim()) {
      setError("Enter your place.");
      return;
    }
    if (!draft.gender || draft.gender === "Self-describe"
      || (draft.gender.startsWith("Self-describe:") && !draft.gender.slice("Self-describe:".length).trim())) {
      setError(draft.gender ? "Enter how you describe your gender." : "Choose your gender.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await apiClient<ProfileData>("/profile", {
        method: "PUT",
        body: JSON.stringify({
          username: draft.username.trim(),
          dateOfBirth: draft.dateOfBirth,
          gender: draft.gender,
          location: draft.location.trim(),
          bio: draft.bio.trim() || null,
          avatarUrl: draft.avatarUrl
        })
      });
      if (!response.data) throw new Error("Your profile could not be saved.");
      setDraft({
        username: response.data.username,
        dateOfBirth: response.data.dateOfBirth ?? "",
        gender: response.data.gender ?? "",
        location: response.data.location ?? "",
        bio: response.data.bio ?? "",
        avatarUrl: response.data.avatarUrl
      });
      setProfileEmail(response.data.email);
      setSavedProfile(response.data);
      setSaved(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const isSelfDescribed = draft.gender.startsWith("Self-describe:");
  const selectedGender = isSelfDescribed ? "Self-describe" : draft.gender;
  const profileLink = savedProfile?.username.trim()
    ? ExpoLinking.createURL(`/profile/${savedProfile.profileId}`)
    : "";

  async function copyProfileLink() {
    try {
      await Clipboard.setStringAsync(profileLink);
      Alert.alert("Profile link copied", "Anyone with this link can view your profile details.");
    } catch {
      Alert.alert("Could not copy link", "Please try copying your profile link again.");
    }
  }

  async function shareProfileLink() {
    try {
      await Share.share({
        title: `${savedProfile?.username ?? "My"} Wishora profile`,
        message: `View my Wishora profile: ${profileLink}`
      });
    } catch {
      Alert.alert("Could not share profile", "Please try sharing your profile link again.");
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[styles.content, !compact && styles.contentWide]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topbar}>
          <BrandMark compact />
            <Text style={styles.topbarCaption}>YOUR WISHORA</Text>
        </View>

        <View style={styles.editorHeading}>
            <View style={styles.editorHeadingCopy}>
              <Text style={styles.editorEyebrow}>A LITTLE ABOUT YOU</Text>
              <Text style={styles.editorTitle}>Hi, {draft.username.trim() || "friend"}!</Text>
              <Text style={styles.editorSubtitle}>Make your Wishora profile feel like you.</Text>
          </View>
            <View style={styles.headingSparkle}><Text style={styles.headingSparkleText}>✦</Text></View>
        </View>

        <View style={styles.editorCard}>
            <View style={styles.photoSection}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose a profile photo"
                onPress={() => void chooseProfilePhoto()}
              >
                {draft.avatarUrl
                  ? <Image source={{ uri: draft.avatarUrl }} style={styles.profilePhoto} />
                  : <View style={styles.photoPlaceholder}><Text style={styles.photoPlaceholderIcon}>♡</Text></View>}
              </Pressable>
              <View style={styles.photoCopy}>
                <Text style={styles.photoTitle}>Your photo</Text>
                <Text style={styles.photoHint}>A friendly face makes it personal.</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={draft.avatarUrl ? "Change photo" : "Add photo"}
                  onPress={() => void chooseProfilePhoto()}
                  style={({ pressed }) => [styles.photoActionButton, pressed && styles.rowPressed]}
                >
                  <Text style={styles.photoAction}>{draft.avatarUrl ? "Change photo" : "Add photo"}</Text>
                </Pressable>
              </View>
            </View>

            {loadingProfile ? (
              <View style={styles.loadingProfile}>
                <ActivityIndicator color={colors.purple} />
                <Text style={styles.loadingText}>Loading your profile…</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <View style={[styles.fieldRow, compact && styles.fieldRowCompact]}>
                <View style={styles.fieldColumn}>
                  <Text style={styles.inputLabel}>Username</Text>
                  <TextInput
                    accessibilityLabel="Username"
                    autoCapitalize="words"
                    maxLength={80}
                    onChangeText={(value) => updateDraft("username", value)}
                    placeholder="Your name"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    value={draft.username}
                  />
                </View>
                <View style={styles.fieldColumn}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <View accessibilityLabel={`Email address, locked${profileEmail ? `: ${profileEmail}` : ""}`} style={[styles.input, styles.readOnlyInput, styles.emailRow]}>
                    <Text numberOfLines={1} style={styles.emailText}>{profileEmail || "Email unavailable"}</Text>
                    <Text accessibilityLabel="Locked" style={styles.lockIcon}>🔒</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.fieldRow, compact && styles.fieldRowCompact]}>
                <View style={styles.fieldColumn}>
                  <DatePickerField
                    label="Date of birth"
                    maximumDate={toIsoDate(new Date())}
                    minimumDate="1900-01-01"
                    onChange={(value) => updateDraft("dateOfBirth", value)}
                    value={draft.dateOfBirth}
                  />
                </View>
                <View style={styles.fieldColumn}>
                  <Text style={styles.inputLabel}>Place</Text>
                  <TextInput
                    accessibilityLabel="Place"
                    maxLength={120}
                    onChangeText={(value) => updateDraft("location", value)}
                    placeholder="City or town"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                    value={draft.location}
                  />
                </View>
              </View>

              <View style={styles.fieldFull}>
                <Text style={styles.inputLabel}>Gender</Text>
                <View style={styles.genderChoices}>
                  {genderOptions.map((option) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: selectedGender === option }}
                      key={option}
                      onPress={() => updateDraft("gender", option)}
                      style={[styles.genderChoice, selectedGender === option && styles.genderChoiceSelected]}
                    >
                      <Text style={[styles.genderChoiceText, selectedGender === option && styles.genderChoiceTextSelected]}>{option}</Text>
                    </Pressable>
                  ))}
                </View>
                {isSelfDescribed ? (
                  <TextInput
                    accessibilityLabel="Describe your gender"
                    maxLength={80}
                    onChangeText={(value) => updateDraft("gender", `Self-describe: ${value}`)}
                    placeholder="How do you describe your gender?"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, styles.selfDescribeInput]}
                    value={draft.gender.replace(/^Self-describe:\s*/, "").replace(/^Self-describe$/, "")}
                  />
                ) : null}
              </View>

              <View style={styles.fieldFull}>
                <Text style={styles.inputLabel}>Bio</Text>
                <TextInput
                  accessibilityLabel="Bio"
                  maxLength={500}
                  multiline
                  onChangeText={(value) => updateDraft("bio", value)}
                  placeholder="A little about you..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.bioInput]}
                  textAlignVertical="top"
                  value={draft.bio}
                />
              </View>

              {!!error && <View accessibilityRole="alert" style={styles.formError}><Text style={styles.formErrorText}>{error}</Text></View>}
              {saved ? <Text style={styles.savedMessage}>Your profile has been saved.</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={saving || loadingProfile}
                onPress={() => void saveProfile()}
                style={({ pressed }) => [styles.saveButton, (pressed || saving || loadingProfile) && styles.saveButtonPressed]}
              >
                {saving
                  ? <ActivityIndicator color={colors.white} />
                  : <Text style={styles.saveButtonText}>Save changes</Text>}
              </Pressable>
            </View>
        </View>

        {savedProfile ? (
            <View style={styles.profileCard}>
              <View style={styles.profileCardHeading}>
                {savedProfile.avatarUrl
                  ? <Image source={{ uri: savedProfile.avatarUrl }} style={styles.profileCardPhoto} />
                  : <View style={styles.profileCardPhotoPlaceholder}><Text style={styles.profileCardPhotoPlaceholderText}>♡</Text></View>}
                <View style={styles.profileCardIdentity}>
                  <Text style={styles.profileCardEyebrow}>YOUR WISHORA PROFILE</Text>
                  <Text style={styles.profileCardName}>{savedProfile.username || "Your name"}</Text>
                  <Text style={styles.profileCardEmail}>🔒 {savedProfile.email}</Text>
                </View>
              </View>
              <View style={styles.profileCardDivider} />
              <View style={styles.profileCardDetails}>
                <View style={styles.profileCardDetail}>
                  <Text style={styles.profileCardLabel}>DATE OF BIRTH</Text>
                  <Text style={styles.profileCardValue}>{savedProfile.dateOfBirth
                    ? new Date(`${savedProfile.dateOfBirth}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
                    : "Not provided"}</Text>
                </View>
                <View style={styles.profileCardDetail}>
                  <Text style={styles.profileCardLabel}>GENDER</Text>
                  <Text style={styles.profileCardValue}>{savedProfile.gender || "Not provided"}</Text>
                </View>
                <View style={styles.profileCardDetail}>
                  <Text style={styles.profileCardLabel}>PLACE</Text>
                  <Text style={styles.profileCardValue}>{savedProfile.location || "Not provided"}</Text>
                </View>
                {savedProfile.bio ? (
                  <View style={[styles.profileCardDetail, styles.profileBioDetail]}>
                    <Text style={styles.profileCardLabel}>A LITTLE ABOUT ME</Text>
                    <Text style={styles.profileCardValue}>{savedProfile.bio}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.profileLinkSection}>
                <View style={styles.profileLinkHeading}>
                  <View>
                    <Text style={styles.profileCardLabel}>YOUR PROFILE LINK</Text>
                    <Text style={styles.profileLinkHint}>Share a little Wishora with your people.</Text>
                  </View>
                  <Text style={styles.profileLinkIcon}>↗</Text>
                </View>
                {profileLink ? (
                  <>
                    <Text selectable numberOfLines={1} style={styles.profileLinkText}>{profileLink}</Text>
                    <View style={styles.profileLinkActions}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void copyProfileLink()}
                        style={({ pressed }) => [styles.profileLinkButton, pressed && styles.rowPressed]}
                      >
                        <Text style={styles.profileLinkButtonText}>Copy link</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void shareProfileLink()}
                        style={({ pressed }) => [styles.profileLinkButton, styles.profileShareButton, pressed && styles.rowPressed]}
                      >
                        <Text style={[styles.profileLinkButtonText, styles.profileShareButtonText]}>Share profile</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.profileLinkWarning}>Anyone with this link can view your profile details.</Text>
                  </>
                ) : (
                  <Text style={styles.profileLinkHint}>Save your profile to create a shareable link.</Text>
                )}
              </View>
            </View>
        ) : null}

        <View style={styles.quickActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/(tabs)/wishlists")}
              style={({ pressed }) => [styles.quickTile, pressed && styles.rowPressed]}
            >
              <View style={[styles.quickIcon, styles.quickPurple]}><Text style={styles.quickIconText}>♡</Text></View>
              <Text style={styles.quickTitle}>Wishlists</Text>
              <Text style={styles.quickSubtitle}>Your saved wishes</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void contactByEmail()}
              style={({ pressed }) => [styles.quickTile, pressed && styles.rowPressed]}
            >
              <View style={[styles.quickIcon, styles.quickYellow]}><Text style={[styles.quickIconText, styles.quickIconPurple]}>✉</Text></View>
              <Text style={styles.quickTitle}>Contact</Text>
              <Text style={styles.quickSubtitle}>Open email app</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/(tabs)/discover")}
              style={({ pressed }) => [styles.quickTile, pressed && styles.rowPressed]}
            >
              <View style={[styles.quickIcon, styles.quickCream]}><Text style={[styles.quickIconText, styles.quickIconPurple]}>✦</Text></View>
              <Text style={styles.quickTitle}>Gifts</Text>
              <Text style={styles.quickSubtitle}>Explore gift ideas</Text>
            </Pressable>
        </View>

        <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSignOutError("");
              setShowSignOutConfirm(true);
            }}
            style={({ pressed }) => [styles.signOutButton, pressed && styles.rowPressed]}
        >
            <Text style={styles.signOutIcon}>↗</Text>
            <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerHeart}>♡</Text>
          <Text style={styles.footerText}>Made for the little things you love.</Text>
        </View>
      </ScrollView>
      <Modal
        visible={showSignOutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => {
            if (!signingOut) setShowSignOutConfirm(false);
        }}
      >
        <View style={styles.modalOverlay}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sign out confirmation"
              disabled={signingOut}
              onPress={() => setShowSignOutConfirm(false)}
              style={StyleSheet.absoluteFill}
            />
            <View accessibilityViewIsModal style={styles.confirmCard}>
              <View style={styles.confirmIcon}><Text style={styles.confirmIconText}>↗</Text></View>
              <Text style={styles.confirmTitle}>Leaving Wishora?</Text>
              <Text style={styles.confirmCopy}>You can sign back in anytime to find your saved wishes.</Text>
              {!!signOutError && <Text accessibilityRole="alert" style={styles.signOutError}>{signOutError}</Text>}
              <View style={styles.confirmActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={signingOut}
                  onPress={() => setShowSignOutConfirm(false)}
                  style={({ pressed }) => [styles.cancelSignOutButton, pressed && styles.rowPressed]}
                >
                  <Text style={styles.cancelSignOutText}>Stay</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={signingOut}
                  onPress={() => void confirmSignOut()}
                  style={({ pressed }) => [styles.confirmSignOutButton, (pressed || signingOut) && styles.saveButtonPressed]}
                >
                  {signingOut
                    ? <ActivityIndicator color={colors.white} />
                    : <Text style={styles.confirmSignOutText}>Sign out</Text>}
                </Pressable>
              </View>
            </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl, maxWidth: sizing.contentMaxWidth, width: "100%", alignSelf: "center" },
  contentWide: { maxWidth: 900, paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40, marginBottom: spacing.md },
  topbarCaption: { color: colors.purple, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill, fontSize: 9, fontWeight: "900", letterSpacing: 0.9 },
  editorHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  editorHeadingCopy: { flex: 1 },
  editorEyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  editorTitle: { color: colors.text, fontSize: 25, fontWeight: "900", marginTop: spacing.xxs },
  editorSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xxs },
  headingSparkle: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.yellowSoft, marginLeft: spacing.md },
  headingSparkleText: { color: colors.purple, fontSize: 23, fontWeight: "900" },
  editorCard: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.md, ...shadows.card },
  photoSection: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingBottom: spacing.md, marginBottom: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.border },
  profilePhoto: { width: 76, height: 76, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, borderWidth: 3, borderColor: colors.purpleTint },
  photoPlaceholder: { width: 76, height: 76, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.purpleTint },
  photoPlaceholderIcon: { color: colors.purple, fontSize: 30, fontWeight: "700" },
  photoCopy: { flex: 1 },
  photoTitle: { color: colors.text, fontSize: 14, fontWeight: "900" },
  photoHint: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  photoActionButton: { alignSelf: "flex-start", marginTop: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  photoAction: { color: colors.purpleDeep, fontSize: 11, fontWeight: "900" },
  loadingProfile: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.sm },
  loadingText: { color: colors.textMuted, fontSize: 12 },
  form: { gap: spacing.sm },
  fieldRow: { flexDirection: "row", gap: spacing.md },
  fieldRowCompact: { flexDirection: "column", gap: spacing.xs },
  fieldColumn: { flex: 1, minWidth: 0 },
  fieldFull: { width: "100%" },
  inputLabel: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800", marginBottom: spacing.xs },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.white, color: colors.text, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, fontSize: 13 },
  readOnlyInput: { backgroundColor: colors.purpleSoft, borderColor: colors.purpleTint },
  emailRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs },
  emailText: { flex: 1, minWidth: 0, color: colors.textMuted, fontSize: 12 },
  lockIcon: { fontSize: 13 },
  genderChoices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginBottom: spacing.xs },
  genderChoice: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill, paddingVertical: 7, paddingHorizontal: spacing.sm, backgroundColor: colors.white },
  genderChoiceSelected: { backgroundColor: colors.purpleSoft, borderColor: colors.purple },
  genderChoiceText: { color: colors.textMuted, fontSize: 11, fontWeight: "700" },
  genderChoiceTextSelected: { color: colors.purpleDeep },
  selfDescribeInput: { marginTop: spacing.xs },
  bioInput: { minHeight: 82, paddingTop: spacing.sm },
  formError: { borderRadius: radii.md, backgroundColor: colors.errorBackground, padding: spacing.sm, marginTop: spacing.xs },
  formErrorText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  savedMessage: { color: colors.success, fontSize: 12, fontWeight: "800", marginTop: spacing.xs },
  saveButton: { minHeight: 44, minWidth: 142, alignSelf: "flex-end", alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.lg, marginTop: spacing.xs },
  saveButtonPressed: { opacity: 0.75 },
  saveButtonText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  profileCard: { borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.md, marginTop: spacing.md, borderWidth: 1, borderColor: colors.purpleTint, ...shadows.card },
  profileCardHeading: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  profileCardPhoto: { width: 68, height: 68, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, borderWidth: 2, borderColor: colors.purpleTint },
  profileCardPhotoPlaceholder: { width: 68, height: 68, borderRadius: radii.pill, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  profileCardPhotoPlaceholderText: { color: colors.purple, fontSize: 30, fontWeight: "800" },
  profileCardIdentity: { flex: 1 },
  profileCardEyebrow: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  profileCardName: { color: colors.text, fontSize: 19, fontWeight: "900", marginTop: spacing.xxs },
  profileCardEmail: { color: colors.textMuted, fontSize: 11, marginTop: spacing.xxs },
  profileCardDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  profileCardDetails: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.sm },
  profileCardDetail: { width: "48%", gap: 3, paddingVertical: spacing.xxs },
  profileBioDetail: { width: "100%" },
  profileCardLabel: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  profileCardValue: { color: colors.text, fontSize: 12, lineHeight: 18, fontWeight: "600" },
  profileLinkSection: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm },
  profileLinkHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  profileLinkHint: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  profileLinkIcon: { color: colors.purple, fontSize: 18, fontWeight: "900" },
  profileLinkText: { color: colors.textMuted, fontSize: 10, lineHeight: 15, marginTop: spacing.xs },
  profileLinkActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  profileLinkButton: { flex: 1, minHeight: 40, borderRadius: radii.pill, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  profileShareButton: { backgroundColor: colors.purple },
  profileLinkButtonText: { color: colors.purpleDeep, fontSize: 11, fontWeight: "900" },
  profileShareButtonText: { color: colors.white },
  profileLinkWarning: { color: colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: spacing.xs },
  quickActions: { flexDirection: "row", gap: spacing.xs, marginTop: spacing.md },
  quickTile: { flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.sm, borderWidth: 1, borderColor: colors.border, ...shadows.card },
  quickIcon: { width: 34, height: 34, borderRadius: radii.sm, alignItems: "center", justifyContent: "center" },
  quickPurple: { backgroundColor: colors.purpleTint },
  quickYellow: { backgroundColor: colors.yellowSoft },
  quickCream: { backgroundColor: colors.cream },
  quickIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  quickIconPurple: { color: colors.purpleDeep },
  quickTitle: { color: colors.text, fontSize: 12, fontWeight: "900", marginTop: spacing.xs },
  quickSubtitle: { color: colors.textMuted, fontSize: 9, lineHeight: 13, marginTop: 2 },
  rowPressed: { opacity: 0.75 },
  signOutButton: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.errorBackground, borderRadius: radii.pill, backgroundColor: colors.white, marginTop: spacing.md },
  signOutIcon: { color: colors.error, fontSize: 16, fontWeight: "900" },
  signOutText: { color: colors.error, fontSize: 12, fontWeight: "900" },
  footer: { alignItems: "center", flexDirection: "row", justifyContent: "center", gap: spacing.xs, paddingVertical: spacing.md },
  footerHeart: { color: colors.purple, fontSize: 17, fontWeight: "900" },
  footerText: { color: colors.textMuted, fontSize: 11, fontWeight: "600" },
  modalOverlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.lg, backgroundColor: "rgba(41,35,51,0.42)" },
  confirmCard: { width: "100%", maxWidth: 360, borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.lg, alignItems: "center", ...shadows.card },
  confirmIcon: { width: 48, height: 48, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.purpleSoft },
  confirmIconText: { color: colors.purple, fontSize: 24, fontWeight: "900" },
  confirmTitle: { color: colors.text, fontSize: 19, fontWeight: "900", marginTop: spacing.md },
  confirmCopy: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: spacing.xs },
  signOutError: { color: colors.error, fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: spacing.sm },
  confirmActions: { flexDirection: "row", gap: spacing.sm, width: "100%", marginTop: spacing.lg },
  cancelSignOutButton: { flex: 1, minHeight: 44, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.purpleSoft },
  cancelSignOutText: { color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  confirmSignOutButton: { flex: 1, minHeight: 44, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.error },
  confirmSignOutText: { color: colors.white, fontSize: 12, fontWeight: "900" }
});
