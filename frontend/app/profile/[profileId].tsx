import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { colors, radii, shadows, sizing, spacing } from "../../theme/tokens";

type PublicProfile = {
  profileId: string;
  username: string;
  email: string;
  dateOfBirth: string | null;
  gender: string | null;
  location: string | null;
  bio: string | null;
  avatarUrl: string | null;
};

export default function SharedProfile() {
  const router = useRouter();
  const { profileId } = useLocalSearchParams<{ profileId?: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!profileId) {
      setError("This profile link is invalid.");
      setLoading(false);
      return;
    }
    let active = true;
    void apiClient<PublicProfile>(`/profile/public/${encodeURIComponent(profileId)}`)
      .then((response) => {
        if (!active) return;
        if (!response.data) {
          setError("This profile could not be found.");
          return;
        }
        setProfile(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Could not load this profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profileId]);

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.topbar}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <BrandMark compact />
        <View style={styles.backButtonSpacer} />
      </View>
      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.purple} />
          <Text style={styles.stateText}>Loading profile…</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <Text style={styles.errorTitle}>Profile unavailable</Text>
          <Text style={styles.stateText}>{error}</Text>
        </View>
      ) : profile ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>WISHORA PROFILE</Text>
            <View style={styles.identity}>
              {profile.avatarUrl
                ? <Image source={{ uri: profile.avatarUrl }} style={styles.photo} />
                : <View style={styles.photoPlaceholder}><Text style={styles.photoPlaceholderText}>♡</Text></View>}
              <View style={styles.identityCopy}>
                <Text style={styles.name}>{profile.username}</Text>
                <Text selectable style={styles.email}>{profile.email}</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <ProfileDetail label="DATE OF BIRTH" value={formatDate(profile.dateOfBirth)} />
            <ProfileDetail label="GENDER" value={profile.gender || "Not provided"} />
            <ProfileDetail label="PLACE" value={profile.location || "Not provided"} />
            <ProfileDetail label="BIO" value={profile.bio || "No bio added"} />
            <Text style={styles.disclosure}>This profile was shared by its owner. Details shown here may be visible to anyone with the link.</Text>
          </View>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text selectable style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function formatDate(value: string | null) {
  if (!value) return "Not provided";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Not provided"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  topbar: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 30, lineHeight: 34, marginTop: -4 },
  backButtonSpacer: { width: 40 },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingBottom: spacing.xxl },
  state: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm },
  stateText: { color: colors.textMuted, fontSize: 14, textAlign: "center" },
  errorTitle: { color: colors.text, fontSize: 21, fontWeight: "900" },
  card: { borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadows.card },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  identity: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.md },
  photo: { width: 72, height: 72, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  photoPlaceholder: { width: 72, height: 72, borderRadius: radii.pill, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  photoPlaceholderText: { color: colors.purple, fontSize: 34, fontWeight: "800" },
  identityCopy: { flex: 1 },
  name: { color: colors.text, fontSize: 21, fontWeight: "900" },
  email: { color: colors.textMuted, fontSize: 12, marginTop: spacing.xxs },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  detail: { marginBottom: spacing.md },
  detailLabel: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  detailValue: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: "600", marginTop: 3 },
  disclosure: { color: colors.textMuted, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md, fontSize: 10, lineHeight: 15 }
});
