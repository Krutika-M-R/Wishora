import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import BrandMark from "../components/BrandMark";
import { useAppStore } from "../stores/app-store";
import { colors, radii, shadows, spacing, typography } from "../theme/tokens";

const slides = [
  {
    eyebrow: "YOUR KIND OF THOUGHTFUL",
    title: "Keep every good idea close.",
    copy: "Save the things you love, so your people always have a little inspiration.",
    mark: "♡"
  },
  {
    eyebrow: "MAKE THE MOMENT",
    title: "Celebrate all the little things.",
    copy: "Keep birthdays, big days, and just-because moments on your radar.",
    mark: "✦"
  },
  {
    eyebrow: "BETTER, TOGETHER",
    title: "Make giving a team effort.",
    copy: "Share your wishes with the people who make every occasion special.",
    mark: "+"
  }
];

export default function OnboardingScreen() {
  const [activeSlide, setActiveSlide] = useState(0);
  const router = useRouter();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const slide = slides[activeSlide];

  function finish() {
    completeOnboarding();
    router.replace("/auth");
  }

  function advance() {
    if (activeSlide < slides.length - 1) {
      setActiveSlide((current) => current + 1);
      return;
    }
    finish();
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <BrandMark compact />
        <Pressable accessibilityRole="button" onPress={finish} hitSlop={12}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.illustration}>
          <View style={styles.artHalo} />
          <View style={styles.artDot} />
          <View style={styles.artDotSmall} />
          <View style={styles.artCard}>
            <Text style={styles.artMark}>{slide.mark}</Text>
            <View style={styles.artLine} />
            <View style={[styles.artLine, styles.artLineShort]} />
            <View style={styles.artPill}><Text style={styles.artPillText}>A LITTLE JOY</Text></View>
          </View>
        </View>

        <View style={styles.copy}>
          <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.description}>{slide.copy}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.pagination} accessibilityLabel={`Page ${activeSlide + 1} of ${slides.length}`}>
          {slides.map((item, index) => (
            <View key={item.eyebrow} style={[styles.dot, index === activeSlide && styles.dotActive]} />
          ))}
        </View>
        <ActionButton label={activeSlide === slides.length - 1 ? "Let’s get started" : "Continue"} onPress={advance} trailing={<Text style={styles.arrow}>→</Text>} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  skip: { color: colors.purple, fontSize: 15, fontWeight: "800", padding: spacing.xs },
  content: { flex: 1, alignItems: "center", justifyContent: "center", width: "100%", maxWidth: 620, alignSelf: "center" },
  illustration: { width: 250, height: 230, alignItems: "center", justifyContent: "center" },
  artHalo: { position: "absolute", width: 210, height: 210, borderRadius: radii.pill, backgroundColor: colors.yellow },
  artCard: { width: 156, height: 174, borderRadius: radii.lg, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }], ...shadows.card },
  artMark: { color: colors.purple, fontSize: 62, lineHeight: 76, fontWeight: "900" },
  artLine: { width: 90, height: 6, borderRadius: radii.pill, backgroundColor: colors.purpleTint, marginTop: spacing.xs },
  artLineShort: { width: 60, backgroundColor: colors.yellow },
  artPill: { marginTop: spacing.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.purple },
  artPillText: { color: colors.white, fontSize: 9, fontWeight: "900", letterSpacing: 0.8 },
  artDot: { position: "absolute", top: 16, right: 32, width: 26, height: 26, borderRadius: radii.pill, backgroundColor: colors.purple },
  artDotSmall: { position: "absolute", bottom: 30, left: 20, width: 14, height: 14, borderRadius: radii.pill, backgroundColor: colors.purpleSecondary },
  copy: { alignItems: "center", paddingHorizontal: spacing.md, marginTop: spacing.lg },
  eyebrow: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.2, textAlign: "center" },
  title: { color: colors.text, fontSize: 32, lineHeight: 39, fontWeight: "900", letterSpacing: -1, textAlign: "center", marginTop: spacing.sm },
  description: { color: colors.textMuted, fontSize: 16, lineHeight: 25, textAlign: "center", marginTop: spacing.sm, maxWidth: 440 },
  footer: { width: "100%", maxWidth: 460, alignSelf: "center", gap: spacing.lg },
  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: radii.pill, backgroundColor: colors.purpleTint },
  dotActive: { width: 26, backgroundColor: colors.purple },
  arrow: { color: colors.purple, fontSize: 22, fontWeight: "700" }
});
