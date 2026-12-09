import { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { useAuthStore } from "../../stores/auth-store";
import { isOccasionBannerImage } from "../../utils/occasion-banner";
import { colors, radii, shadows, sizing, spacing, typography } from "../../theme/tokens";

type WishlistSummary = {
  id: string;
  title: string;
  itemCount: number;
};

type OccasionSummary = {
  id: string;
  occasionType: string;
  title: string;
  occasionDate: string;
  occasionTime: string | null;
  venue: string | null;
  bannerUrl: string | null;
};

type DreamSummary = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetBudget: number;
  collectedAmount: number;
  progress: number;
  shareCode: string;
};

const featureCards = [
  { title: "Wishlists", subtitle: "Your saved ideas", icon: "♡", route: "/(tabs)/wishlists", tint: colors.purpleTint },
  { title: "Occasions", subtitle: "Dates worth celebrating", icon: "✦", route: "/(tabs)/occasions", tint: colors.yellowSoft }
];

const giftingCards = [
  { title: "Gifts received", subtitle: "Confirm thoughtful gifts", icon: "🎁", route: "/gifts/received", tint: colors.purpleSoft },
  { title: "Gifts given", subtitle: "Track gifts to others", icon: "↗", route: "/gifts/given", tint: colors.cream }
];

const quickActions = [
  { title: "Create wishlist", subtitle: "Add a new wish list", icon: "＋", route: "/(tabs)/wishlists" },
  { title: "Add occasion", subtitle: "Start a celebration", icon: "✦", route: "/occasion-create" },
  { title: "Find a gift", subtitle: "Explore discovery", icon: "⌕", route: "/(tabs)/discover" },
  { title: "View profile", subtitle: "Your Wishora account", icon: "○", route: "/(tabs)/profile" }
];

function formatOccasionDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export default function Dashboard() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [wishlists, setWishlists] = useState<WishlistSummary[]>([]);
  const [occasions, setOccasions] = useState<OccasionSummary[]>([]);
  const [occasionsError, setOccasionsError] = useState("");
  const [dreams, setDreams] = useState<DreamSummary[]>([]);
  const [dreamsError, setDreamsError] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileNameError, setProfileNameError] = useState("");
  const compact = width < 600;

  const loadWishlists = useCallback(async () => {
    try {
      const response = await apiClient<WishlistSummary[]>("/wishlists");
      setWishlists(response.data ?? []);
    } catch {
      setWishlists([]);
    }
  }, []);

  const loadOccasions = useCallback(async () => {
    try {
      const response = await apiClient<OccasionSummary[]>("/occasions");
      setOccasions(response.data ?? []);
      setOccasionsError("");
    } catch (requestError) {
      setOccasionsError(requestError instanceof Error ? requestError.message : "Could not load occasions.");
    }
  }, []);

  const loadDreams = useCallback(async () => {
    try {
      const response = await apiClient<DreamSummary[]>("/dreams");
      setDreams(response.data ?? []);
      setDreamsError("");
    } catch (requestError) {
      setDreamsError(requestError instanceof Error ? requestError.message : "Could not load dreams.");
    }
  }, []);

  const loadProfileName = useCallback(async () => {
    try {
      const response = await apiClient<{ username: string }>("/profile");
      if (!response.data?.username?.trim()) throw new Error("Your profile username is unavailable.");
      setProfileName(response.data.username.trim());
      setProfileNameError("");
    } catch (requestError) {
      setProfileNameError(requestError instanceof Error ? requestError.message : "Could not load your profile username.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadWishlists();
      void loadOccasions();
      void loadDreams();
      void loadProfileName();
    }, [loadDreams, loadOccasions, loadProfileName, loadWishlists])
  );

  const greetingName = profileName || "Wishora friend";
  const navigateToDreams = () => router.push("/dreams");

  async function shareWishora() {
    try {
      await Share.share({
        title: "Wishora",
        message: "Discover Wishora and keep thoughtful gift ideas close."
      });
    } catch {
      Alert.alert("Sharing unavailable", "Wishora could not open the share sheet on this device.");
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topbar}>
          <BrandMark compact />
          <View style={styles.topbarActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void shareWishora()}
              style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
            >
              <Text style={styles.shareIcon}>↗</Text>
              <Text style={styles.shareText}>Share</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.push("/(tabs)/profile")}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>{greetingName ? greetingName.charAt(0).toUpperCase() : "W"}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>WELCOME BACK</Text>
          <Text style={styles.title}>Hello, <Text style={styles.titleAccent}>{greetingName}</Text></Text>
          <Text style={styles.subtitle}>A little space for everything you love.</Text>
          {profileNameError ? (
            <Pressable accessibilityRole="button" onPress={() => void loadProfileName()}>
              <Text style={styles.profileNameError}>Couldn’t load your username. Tap to retry.</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>My Wishora</Text>
          <Text style={styles.sectionCount}>{wishlists.length} {wishlists.length === 1 ? "list" : "lists"}</Text>
        </View>
        <View style={[styles.featureGrid, compact && styles.featureGridCompact]}>
          {featureCards.map((feature) => (
            <Pressable
              key={feature.title}
              accessibilityRole="button"
              accessibilityLabel={`Open ${feature.title}`}
              onPress={() => router.push(feature.route)}
              style={({ pressed }) => [
                styles.featureCard,
                { backgroundColor: feature.tint },
                pressed && styles.pressed
              ]}
            >
              <View style={styles.featureIcon}><Text style={styles.featureIconText}>{feature.icon}</Text></View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureSubtitle}>{feature.subtitle}</Text>
              <Text style={styles.featureArrow}>→</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Gifting</Text>
          <Text style={styles.sectionCaption}>Thoughtful gifts, all in one place</Text>
        </View>
        <View style={[styles.featureGrid, compact && styles.featureGridCompact]}>
          {giftingCards.map((feature) => (
            <Pressable
              key={feature.title}
              accessibilityRole="button"
              accessibilityLabel={`Open ${feature.title}`}
              onPress={() => router.push(feature.route)}
              style={({ pressed }) => [styles.featureCard, { backgroundColor: feature.tint }, pressed && styles.pressed]}
            >
              <View style={styles.featureIcon}><Text style={styles.featureIconText}>{feature.icon}</Text></View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureSubtitle}>{feature.subtitle}</Text>
              <Text style={styles.featureArrow}>→</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.dreamsSection}>
          <View style={styles.dreamsHeading}>
            <Pressable accessibilityRole="button" onPress={navigateToDreams}>
              <Text style={styles.sectionTitle}>Dreams &amp; Goals</Text>
              <Text style={styles.dreamsSubtitle}>Dream bigger, together 💜</Text>
            </Pressable>
            <Pressable accessibilityRole="link" onPress={navigateToDreams} style={styles.dreamsViewAll}>
              <Text style={styles.dreamsViewAllText}>View all →</Text>
            </Pressable>
          </View>
          {dreamsError ? (
            <View style={styles.dreamsEmptyCard}>
              <Text style={styles.dreamsEmptyText}>{dreamsError}</Text>
              <Pressable accessibilityRole="button" onPress={() => void loadDreams()} style={styles.dreamCreateButton}>
                <Text style={styles.dreamCreateButtonText}>Retry</Text>
              </Pressable>
            </View>
          ) : dreams.length > 0 ? (
            <View style={styles.dreamPreviewList}>
              {dreams.slice(0, 2).map((dream) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View dream ${dream.title}`}
                  key={dream.id}
                  onPress={navigateToDreams}
                  style={({ pressed }) => [styles.dreamPreviewCard, pressed && styles.pressed]}
                >
                  {dream.imageUrl
                    ? <Image source={{ uri: dream.imageUrl }} style={styles.dreamPreviewImage} />
                    : <View style={styles.dreamPreviewPlaceholder}><Text style={styles.dreamPreviewPlaceholderText}>✦</Text></View>}
                  <View style={styles.dreamPreviewCopy}>
                    <Text numberOfLines={1} style={styles.dreamPreviewTitle}>{dream.title}</Text>
                    <Text style={styles.dreamPreviewBudget}>Target ₹{Number(dream.targetBudget).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</Text>
                  </View>
                  <Text style={styles.dreamPreviewArrow}>›</Text>
                </Pressable>
              ))}
              <Pressable accessibilityRole="button" onPress={navigateToDreams} style={styles.dreamCreateButton}>
                <Text style={styles.dreamCreateButtonText}>＋ Create a dream</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={navigateToDreams} style={({ pressed }) => [styles.dreamsEmptyCard, pressed && styles.pressed]}>
              <View style={styles.dreamsEmptyIcon}><Text style={styles.dreamsEmptyIconText}>✦</Text></View>
              <View style={styles.dreamsEmptyCopy}>
                <Text style={styles.dreamsEmptyTitle}>Start with a dream</Text>
                <Text style={styles.dreamsEmptyText}>Create a goal and invite friends to help it grow.</Text>
              </View>
              <Text style={styles.dreamPreviewArrow}>›</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Upcoming occasions</Text>
        </View>
        {occasionsError ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyCopy}>
              <Text style={styles.emptyTitle}>Couldn’t load your occasions</Text>
              <Text style={styles.emptyDescription}>{occasionsError}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => void loadOccasions()}
              style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
            >
              <Text style={styles.smallButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : occasions.length > 0 ? (
          <View style={styles.occasionList}>
            {occasions.slice(0, 3).map((occasion) => (
              <Pressable
                key={occasion.id}
                accessibilityRole="button"
                accessibilityLabel={`Manage ${occasion.title}`}
                onPress={() => router.push({ pathname: "/occasion-detail", params: { id: occasion.id } })}
                style={({ pressed }) => [styles.occasionCard, pressed && styles.pressed]}
              >
                {isOccasionBannerImage(occasion.bannerUrl) ? (
                  <Image source={{ uri: occasion.bannerUrl! }} style={styles.occasionImage} resizeMode="cover" />
                ) : (
                  <View style={styles.occasionIcon}><Text style={styles.occasionIconText}>✦</Text></View>
                )}
                <View style={styles.occasionCopy}>
                  <Text style={styles.occasionType}>{occasion.occasionType.toUpperCase()}</Text>
                  <Text style={styles.occasionTitle} numberOfLines={1}>{occasion.title}</Text>
                  <Text style={styles.occasionDetails}>
                    {formatOccasionDate(occasion.occasionDate)}
                    {occasion.occasionTime ? ` · ${occasion.occasionTime}` : ""}
                  </Text>
                </View>
                <Text style={styles.occasionArrow}>›</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/(tabs)/occasions")}
              style={styles.allOccasionsButton}
            >
              <Text style={styles.allOccasionsText}>View all occasions →</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>✦</Text></View>
            <View style={styles.emptyCopy}>
              <Text style={styles.emptyTitle}>No upcoming occasions</Text>
              <Text style={styles.emptyDescription}>Create an occasion to see it here.</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/occasion-create")}
              style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
            >
              <Text style={styles.smallButtonText}>Create</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
        </View>
        <View style={[styles.quickGrid, compact && styles.quickGridCompact]}>
          {quickActions.map((action) => (
            <Pressable
              key={action.title}
              accessibilityRole="button"
              accessibilityLabel={action.title}
              onPress={() => router.push(action.route)}
              style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
            >
              <View style={styles.quickIcon}><Text style={styles.quickIconText}>{action.icon}</Text></View>
              <View style={styles.quickCopy}>
                <Text style={styles.quickTitle}>{action.title}</Text>
                <Text style={styles.quickSubtitle}>{action.subtitle}</Text>
              </View>
              <Text style={styles.quickArrow}>›</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Smart picks for you</Text>
            <Text style={styles.sectionCaption}>Fresh ideas start with your wishlists</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(tabs)/discover")}
          style={({ pressed }) => [styles.picksCard, pressed && styles.pressed]}
        >
          <View style={styles.picksArt}>
            <View style={styles.picksGift}><Text style={styles.picksGiftText}>♡</Text></View>
            <View style={styles.picksSpark}><Text style={styles.picksSparkText}>✦</Text></View>
          </View>
          <View style={styles.picksCopy}>
            <Text style={styles.picksEyebrow}>DISCOVER</Text>
            <Text style={styles.picksTitle}>Find your next lovely thing</Text>
            <Text style={styles.picksDescription}>Explore gift discovery while smart recommendations are being prepared.</Text>
            <Text style={styles.picksAction}>Explore gifts →</Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52 },
  topbarActions: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  shareButton: { height: 40, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.md, borderRadius: radii.pill, backgroundColor: colors.white },
  shareIcon: { color: colors.purple, fontSize: 16, fontWeight: "900" },
  shareText: { color: colors.purpleDeep, fontSize: 12, fontWeight: "800" },
  avatar: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple },
  avatarText: { color: colors.yellow, fontSize: 15, fontWeight: "900" },
  greeting: { marginTop: spacing.lg, marginBottom: spacing.md },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.2 },
  title: { color: colors.text, fontSize: 32, lineHeight: 38, fontWeight: "900", letterSpacing: -1, marginTop: spacing.xxs },
  titleAccent: { color: colors.purple },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: spacing.xxs },
  profileNameError: { color: colors.error, fontSize: 11, fontWeight: "700", marginTop: spacing.xs },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: 19, fontWeight: "900", letterSpacing: -0.3 },
  sectionCount: { color: colors.purple, fontSize: 12, fontWeight: "800" },
  sectionCaption: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  featureGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  featureGridCompact: { flexDirection: "row" },
  featureCard: { width: "48%", minHeight: 132, borderRadius: radii.lg, padding: spacing.md, position: "relative", ...shadows.card },
  featureIcon: { width: 38, height: 38, borderRadius: radii.md, backgroundColor: "rgba(255,255,255,0.72)", alignItems: "center", justifyContent: "center" },
  featureIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  featureTitle: { color: colors.text, fontSize: 15, fontWeight: "900", marginTop: spacing.sm },
  featureSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  featureArrow: { position: "absolute", right: spacing.md, bottom: spacing.md, color: colors.purple, fontSize: 19, fontWeight: "900" },
  dreamsSection: { marginTop: spacing.lg, borderRadius: radii.xl, backgroundColor: colors.purpleSoft, padding: spacing.md, borderWidth: 1, borderColor: colors.purpleTint },
  dreamsHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  dreamsSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  dreamsViewAll: { paddingVertical: spacing.xs, paddingLeft: spacing.xs },
  dreamsViewAllText: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  dreamPreviewList: { gap: spacing.xs },
  dreamPreviewCard: { minHeight: 65, flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.xs },
  dreamPreviewImage: { width: 52, height: 52, borderRadius: radii.sm, backgroundColor: colors.purpleSoft },
  dreamPreviewPlaceholder: { width: 52, height: 52, borderRadius: radii.sm, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  dreamPreviewPlaceholderText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  dreamPreviewCopy: { flex: 1 },
  dreamPreviewTitle: { color: colors.text, fontSize: 12, fontWeight: "900" },
  dreamPreviewBudget: { color: colors.purple, fontSize: 10, fontWeight: "800", marginTop: 3 },
  dreamPreviewArrow: { color: colors.purple, fontSize: 23, fontWeight: "800", paddingHorizontal: spacing.xs },
  dreamCreateButton: { minHeight: 38, flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.white, marginTop: spacing.xs },
  dreamCreateButtonText: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  dreamsEmptyCard: { minHeight: 74, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.md, backgroundColor: colors.white, padding: spacing.sm },
  dreamsEmptyIcon: { width: 42, height: 42, borderRadius: radii.md, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  dreamsEmptyIconText: { color: colors.purple, fontSize: 19, fontWeight: "900" },
  dreamsEmptyCopy: { flex: 1 },
  dreamsEmptyTitle: { color: colors.text, fontSize: 12, fontWeight: "900" },
  dreamsEmptyText: { flex: 1, color: colors.textMuted, fontSize: 10, lineHeight: 15 },
  emptyCard: { minHeight: 86, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, ...shadows.card },
  emptyIcon: { width: 46, height: 46, borderRadius: radii.md, backgroundColor: colors.yellowSoft, alignItems: "center", justifyContent: "center" },
  emptyIconText: { color: colors.purple, fontSize: 22, fontWeight: "900" },
  emptyCopy: { flex: 1 },
  emptyTitle: { color: colors.text, fontSize: 13, fontWeight: "900" },
  emptyDescription: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  smallButton: { height: 38, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radii.pill, backgroundColor: colors.purple },
  smallButtonText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  occasionList: { gap: spacing.sm },
  occasionCard: { minHeight: 78, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, ...shadows.card },
  occasionIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.yellowSoft },
  occasionImage: { width: 58, height: 58, borderRadius: radii.md },
  occasionIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  occasionCopy: { flex: 1 },
  occasionType: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  occasionTitle: { color: colors.text, fontSize: 14, fontWeight: "900", marginTop: 2 },
  occasionDetails: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  occasionArrow: { color: colors.purple, fontSize: 24, fontWeight: "800" },
  allOccasionsButton: { alignSelf: "flex-end", padding: spacing.xs },
  allOccasionsText: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  quickGridCompact: { flexDirection: "row" },
  quickCard: { width: "48%", minHeight: 82, flexDirection: "row", alignItems: "center", gap: spacing.sm, borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.sm, ...shadows.card },
  quickIcon: { width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.purpleSoft, alignItems: "center", justifyContent: "center" },
  quickIconText: { color: colors.purple, fontSize: 17, fontWeight: "900" },
  quickCopy: { flex: 1 },
  quickTitle: { color: colors.text, fontSize: 12, fontWeight: "900" },
  quickSubtitle: { color: colors.textMuted, fontSize: 10, lineHeight: 14, marginTop: 2 },
  quickArrow: { color: colors.purple, fontSize: 22, fontWeight: "900" },
  picksCard: { minHeight: 150, flexDirection: "row", overflow: "hidden", borderRadius: radii.xl, backgroundColor: colors.purpleSoft, borderWidth: 1, borderColor: colors.purpleTint },
  picksArt: { width: "38%", minHeight: 150, alignItems: "center", justifyContent: "center", backgroundColor: colors.yellowSoft },
  picksGift: { width: 82, height: 82, borderRadius: radii.lg, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] },
  picksGiftText: { color: colors.purple, fontSize: 38, fontWeight: "900" },
  picksSpark: { position: "absolute", right: 18, top: 18, width: 32, height: 32, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center" },
  picksSparkText: { color: colors.yellow, fontSize: 16, fontWeight: "900" },
  picksCopy: { flex: 1, justifyContent: "center", padding: spacing.md },
  picksEyebrow: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  picksTitle: { color: colors.text, fontSize: 17, lineHeight: 21, fontWeight: "900", marginTop: spacing.xs },
  picksDescription: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: spacing.xs },
  picksAction: { color: colors.purple, fontSize: 12, fontWeight: "900", marginTop: spacing.sm },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] }
});
