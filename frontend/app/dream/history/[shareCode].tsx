import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "../../../components/BrandMark";
import { apiClient } from "../../../services/api-client";
import { colors, radii, shadows, sizing, spacing } from "../../../theme/tokens";

type Contribution = {
  id: string;
  contributorName: string;
  amount: number | null;
  message: string | null;
  avatarUrl: string | null;
  type: string;
  createdAt: string | null;
  status: string;
};

type DreamHistory = {
  title: string;
  isOwner: boolean;
  contributions: Contribution[];
};

function money(value: number) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "♡";
}

function dateLabel(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString();
}

export default function DreamContributionHistoryScreen() {
  const router = useRouter();
  const { shareCode } = useLocalSearchParams<{ shareCode?: string }>();
  const [dream, setDream] = useState<DreamHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    if (!shareCode) {
      setError("This dream link is invalid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await apiClient<DreamHistory>(`/dreams/shared/${encodeURIComponent(shareCode)}`);
      if (!response.data) throw new Error("Contribution history could not be loaded.");
      setDream(response.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load contribution history.");
    } finally {
      setLoading(false);
    }
  }, [shareCode]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.topbar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <BrandMark compact />
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>DREAM SUPPORTERS 💜</Text>
        <Text style={styles.title}>Contribution history</Text>
        {dream ? <Text style={styles.subtitle}>{dream.title}</Text> : null}
        {loading ? (
          <View style={styles.state}><ActivityIndicator color={colors.purple} /><Text style={styles.stateText}>Loading contributions…</Text></View>
        ) : error ? (
          <View accessibilityRole="alert" style={styles.emptyCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => void loadHistory()} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : dream?.contributions.length ? (
          dream.contributions.map((contribution) => (
            <View key={contribution.id} style={styles.contributionCard}>
              {contribution.avatarUrl ? (
                <Image source={{ uri: contribution.avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.initialAvatar}><Text style={styles.initials}>{initials(contribution.contributorName)}</Text></View>
              )}
              <View style={styles.contributionCopy}>
                <View style={styles.row}>
                  <Text style={styles.name}>{contribution.contributorName}</Text>
                  {contribution.amount !== null ? <Text style={styles.amount}>{money(contribution.amount)}</Text> : null}
                </View>
                <Text style={styles.meta}>
                  {contribution.status === "PENDING" && dream.isOwner ? "Awaiting confirmation" : contribution.status.toLowerCase()}
                  {" · "}{dateLabel(contribution.createdAt)}
                </Text>
                {contribution.message ? <Text style={styles.message}>“{contribution.message}”</Text> : null}
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No contributions yet</Text>
            <Text style={styles.stateText}>Every bit of support will be remembered here.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  topbar: { minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.purple, fontSize: 30, lineHeight: 34, marginTop: -4 },
  spacer: { width: 40 },
  content: { width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 0.8, marginTop: spacing.md },
  title: { color: colors.purpleDeep, fontSize: 24, lineHeight: 30, fontWeight: "900", marginTop: spacing.xs },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: spacing.xs, marginBottom: spacing.md },
  state: { minHeight: 180, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  stateText: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  contributionCard: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, backgroundColor: colors.white, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.sm, ...shadows.card },
  avatar: { width: 38, height: 38, borderRadius: radii.pill, backgroundColor: colors.purpleSoft },
  initialAvatar: { width: 38, height: 38, borderRadius: radii.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.purpleSoft },
  initials: { color: colors.purple, fontSize: 11, fontWeight: "900" },
  contributionCopy: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  name: { flex: 1, color: colors.purpleDeep, fontSize: 12, fontWeight: "900" },
  amount: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  meta: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  message: { color: colors.text, fontSize: 11, lineHeight: 16, fontStyle: "italic", marginTop: spacing.sm },
  emptyCard: { alignItems: "center", backgroundColor: colors.white, borderRadius: radii.xl, padding: spacing.lg, marginTop: spacing.md, ...shadows.card },
  emptyTitle: { color: colors.purpleDeep, fontSize: 15, fontWeight: "900", marginBottom: spacing.xs },
  errorText: { color: colors.error, fontSize: 12, fontWeight: "700", textAlign: "center" },
  retryButton: { minHeight: 38, justifyContent: "center", paddingHorizontal: spacing.md, marginTop: spacing.sm },
  retryText: { color: colors.purple, fontSize: 11, fontWeight: "900" }
});
