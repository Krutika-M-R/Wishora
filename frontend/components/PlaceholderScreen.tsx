import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BrandMark from "./BrandMark";
import { colors, radii, shadows, sizing, spacing, typography } from "../theme/tokens";

const pageDetails: Record<string, { eyebrow: string; title: string; copy: string; icon: string; accent: string }> = {
  Wishlists: {
    eyebrow: "YOUR LITTLE WISH BOOK",
    title: "Keep the good ideas close.",
    copy: "Your future wishlists will live here, ready to share with the people who know you best.",
    icon: "♡",
    accent: colors.purpleTint
  },
  Occasions: {
    eyebrow: "SAVE THE DATE",
    title: "Make every day a reason.",
    copy: "Birthdays, milestones, and all the in-between moments will find a home here.",
    icon: "✦",
    accent: colors.yellowSoft
  },
  "Gift discovery": {
    eyebrow: "A LITTLE INSPIRATION",
    title: "Find their kind of lovely.",
    copy: "A thoughtful collection of gift ideas is on its way. The best surprises start with a spark.",
    icon: "⌕",
    accent: colors.purpleSoft
  },
  Profile: {
    eyebrow: "ALL ABOUT YOU",
    title: "Your story, your way.",
    copy: "Your profile and preferences will be ready to personalize in a future update.",
    icon: "○",
    accent: colors.yellowSoft
  }
};

export default function PlaceholderScreen({ title }: { title: string }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const details = pageDetails[title] ?? {
    eyebrow: "MADE FOR MOMENTS",
    title,
    copy: "This corner of Wishora is getting ready for a future update.",
    icon: "✦",
    accent: colors.purpleTint
  };

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <BrandMark compact />
          <View style={styles.comingBadge}><Text style={styles.comingText}>COMING SOON</Text></View>
        </View>
        <View style={[styles.hero, compact && styles.heroCompact]}>
          <View style={[styles.art, compact && styles.artCompact, { backgroundColor: details.accent }]}>
            <View style={styles.artCircle} />
            <View style={styles.artIconWrap}><Text style={styles.artIcon}>{details.icon}</Text></View>
            <View style={styles.artSpark}><Text style={styles.sparkText}>✦</Text></View>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eyebrow}>{details.eyebrow}</Text>
            <Text style={styles.title}>{details.title}</Text>
            <Text style={styles.description}>{details.copy}</Text>
            <View style={styles.note}>
              <View style={styles.noteDot} />
              <Text style={styles.noteText}>We’re putting a little extra thought into this.</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/(tabs)")}
              style={({ pressed }) => [styles.homeButton, pressed && styles.pressed]}
            >
              <Text style={styles.homeButtonText}>Back to your home</Text>
              <Text style={styles.homeArrow}>→</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { flexGrow: 1, width: "100%", maxWidth: sizing.contentMaxWidth, alignSelf: "center", padding: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52 },
  comingBadge: { backgroundColor: colors.yellow, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.pill },
  comingText: { color: colors.purpleDeep, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  hero: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.xxl, paddingVertical: spacing.xl },
  heroCompact: { flexDirection: "column", alignItems: "stretch", gap: spacing.lg },
  art: { flex: 1, minHeight: 330, maxWidth: 430, borderRadius: radii.xl, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  artCompact: { flex: undefined, minHeight: 230, maxWidth: undefined, width: "100%" },
  artCircle: { position: "absolute", width: 260, height: 260, borderRadius: radii.pill, backgroundColor: colors.yellow },
  artIconWrap: { width: 150, height: 150, borderRadius: radii.xl, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-8deg" }], ...shadows.card },
  artIcon: { color: colors.purple, fontSize: 78, fontWeight: "800" },
  artSpark: { position: "absolute", top: 42, right: 38, width: 48, height: 48, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center" },
  sparkText: { color: colors.yellow, fontSize: 24, fontWeight: "900" },
  copy: { flex: 1, alignItems: "flex-start", maxWidth: 480 },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 36, lineHeight: 43, fontWeight: "900", letterSpacing: -1.2, marginTop: spacing.sm },
  description: { color: colors.textMuted, fontSize: 16, lineHeight: 25, marginTop: spacing.sm },
  note: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.md, marginTop: spacing.lg },
  noteDot: { width: 9, height: 9, borderRadius: radii.pill, backgroundColor: colors.yellow },
  noteText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "700" },
  homeButton: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 54, marginTop: spacing.lg, paddingHorizontal: spacing.lg, borderRadius: radii.pill, backgroundColor: colors.purple },
  homeButtonText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  homeArrow: { color: colors.yellow, fontSize: 20, fontWeight: "900" },
  pressed: { opacity: 0.83, transform: [{ scale: 0.99 }] }
});
