import { useCallback, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import BrandMark from "../../components/BrandMark";
import { apiClient } from "../../services/api-client";
import { isOccasionBannerImage } from "../../utils/occasion-banner";
import { colors, radii, shadows, sizing, spacing } from "../../theme/tokens";

type Occasion = {
  id: string;
  occasionType: string;
  title: string;
  occasionDate: string;
  occasionTime: string | null;
  venue: string | null;
  onlineEvent: boolean;
  visibility: string;
  inviteCode: string;
  bannerUrl: string | null;
};

export default function Occasions() {
  const router = useRouter();
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await apiClient<Occasion[]>("/occasions");
      setOccasions(response.data ?? []);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load occasions.");
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  function deleteOccasion(occasion: Occasion) {
    Alert.alert("Delete occasion?", `"${occasion.title}" and its invite will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void apiClient<void>(`/occasions/${occasion.id}`, { method: "DELETE" })
            .then(() => load())
            .catch((requestError) => setError(requestError instanceof Error ? requestError.message : "Could not delete the occasion."));
        }
      }
    ]);
  }

  async function copyLink(occasion: Occasion) {
    await Clipboard.setStringAsync(`wishora://invite/${occasion.inviteCode}`);
    Alert.alert("Invite link copied", "The occasion link is ready to share.");
  }

  async function shareLink(occasion: Occasion) {
    await Share.share({
      title: occasion.title,
      message: `Join ${occasion.title} on Wishora: wishora://invite/${occasion.inviteCode}`
    });
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <BrandMark compact />
          <Pressable accessibilityRole="button" onPress={() => router.push("/occasion-create")} style={styles.createButton}>
            <Text style={styles.createButtonText}>＋ Occasion</Text>
          </Pressable>
        </View>
        <Text style={styles.eyebrow}>CELEBRATIONS</Text>
        <Text style={styles.title}>Upcoming occasions</Text>
        <Text style={styles.subtitle}>Keep every moment close.</Text>

        {!!error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}

        {occasions.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>✦</Text></View>
            <Text style={styles.emptyTitle}>No upcoming occasions</Text>
            <Text style={styles.emptyDescription}>Create a celebration and share a wish-ready invite.</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push("/occasion-create")} style={styles.emptyButton}>
              <Text style={styles.emptyButtonText}>Add occasion</Text>
            </Pressable>
          </View>
        ) : occasions.map((occasion) => (
          <View key={occasion.id} style={styles.card}>
            <View style={styles.cardTop}>
              {isOccasionBannerImage(occasion.bannerUrl) ? (
                <Image source={{ uri: occasion.bannerUrl! }} style={styles.cardImage} resizeMode="cover" />
              ) : (
                <View style={styles.cardIcon}><Text style={styles.cardIconText}>✦</Text></View>
              )}
              <View style={styles.cardCopy}>
                <Text style={styles.cardEyebrow}>{occasion.occasionType.toUpperCase()}</Text>
                <Text style={styles.cardTitle}>{occasion.title}</Text>
                <Text style={styles.cardDetails}>{occasion.occasionDate}{occasion.occasionTime ? ` · ${occasion.occasionTime}` : ""}</Text>
                {!!occasion.venue && <Text style={styles.cardVenue}>{occasion.venue}</Text>}
              </View>
              <View style={styles.visibilityBadge}><Text style={styles.visibilityText}>{occasion.visibility.replace("_", " ")}</Text></View>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={() => router.push({ pathname: "/occasion-detail", params: { id: occasion.id } })}><Text style={styles.actionText}>View</Text></Pressable>
              <Pressable onPress={() => router.push({ pathname: "/occasion-manage", params: { id: occasion.id } })}><Text style={styles.actionText}>Manage</Text></Pressable>
              <Pressable onPress={() => void copyLink(occasion)}><Text style={styles.actionText}>Copy invite</Text></Pressable>
              <Pressable onPress={() => void shareLink(occasion)}><Text style={styles.actionText}>Share</Text></Pressable>
              <Pressable onPress={() => deleteOccasion(occasion)}><Text style={[styles.actionText, styles.dangerText]}>Delete</Text></Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  header: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  createButton: { minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.md },
  createButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
  eyebrow: { color: colors.purple, fontSize: 11, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 32, lineHeight: 38, fontWeight: "900", letterSpacing: -1, marginTop: spacing.xs },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: spacing.xs, marginBottom: spacing.lg },
  errorBox: { borderRadius: radii.md, backgroundColor: colors.errorBackground, padding: spacing.md, marginBottom: spacing.md },
  errorText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  empty: { alignItems: "center", borderRadius: radii.xl, backgroundColor: colors.white, padding: spacing.xl, ...shadows.card },
  emptyIcon: { width: 58, height: 58, alignItems: "center", justifyContent: "center", borderRadius: radii.lg, backgroundColor: colors.yellowSoft },
  emptyIconText: { color: colors.purple, fontSize: 28, fontWeight: "900" },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: "900", marginTop: spacing.md },
  emptyDescription: { maxWidth: 300, color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: spacing.xs },
  emptyButton: { height: 48, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: colors.purple, paddingHorizontal: spacing.lg, marginTop: spacing.lg },
  emptyButtonText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  card: { borderRadius: radii.lg, backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.md, ...shadows.card },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  cardIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: colors.yellowSoft },
  cardImage: { width: 56, height: 56, borderRadius: radii.md },
  cardIconText: { color: colors.purple, fontSize: 20, fontWeight: "900" },
  cardCopy: { flex: 1 },
  cardEyebrow: { color: colors.purple, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "900", marginTop: 2 },
  cardDetails: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  cardVenue: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  visibilityBadge: { borderRadius: radii.pill, backgroundColor: colors.purpleSoft, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  visibilityText: { color: colors.purpleDeep, fontSize: 9, fontWeight: "900", textTransform: "uppercase" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.sm },
  actionText: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  dangerText: { color: colors.error }
});
