import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ActionButton from "../components/ActionButton";
import BrandMark from "../components/BrandMark";
import { colors, radii, shadows, sizing, spacing, typography } from "../theme/tokens";

export default function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const shortScreen = height < 740;

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={[styles.content, compact && styles.contentCompact, shortScreen && styles.contentShort]}>
        <View style={styles.header}>
          <BrandMark compact />
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>MADE FOR MOMENTS</Text>
          </View>
        </View>

        <View style={[styles.heroRow, compact && styles.heroCompact, shortScreen && styles.heroShort]}>
          <View style={[styles.copyColumn, compact && styles.copyColumnCompact]}>
            <View style={[styles.eyebrowPill, compact && styles.eyebrowPillCompact]}>
              <View style={styles.eyebrowDot} />
              <Text style={styles.eyebrow}>GIVE A LITTLE MORE JOY</Text>
            </View>
            <Text style={[styles.title, compact && styles.titleCompact, shortScreen && styles.titleShort]}>
              The joy of{`\n`}
              <Text style={styles.titleAccent}>getting it</Text>{`\n`}
              <Text style={styles.titleItalic}>just right.</Text>
            </Text>
            <Text style={[styles.copy, compact && styles.copyCompact]}>
              Thoughtful wishlists and celebrations, made more joyful for everyone.
            </Text>
            <Link href="/onboarding" asChild>
              <Pressable accessibilityRole="button" style={styles.buttonWrap}>
                <ActionButton label="Start your Wishora" trailing={<Text style={styles.arrow}>→</Text>} />
              </Pressable>
            </Link>
            {!shortScreen && (
              <Text style={styles.socialProof}>
                Make a wish. Share the joy. Celebrate together.
              </Text>
            )}
          </View>

          <View style={[styles.artColumn, compact && styles.artColumnCompact, shortScreen && styles.artColumnShort]}>
            <View style={[styles.artHalo, compact && styles.artHaloCompact]} />
            <View style={[styles.giftCard, compact && styles.giftCardCompact, shortScreen && styles.giftCardShort]}>
              <View style={styles.giftTopline}>
                <Text style={styles.giftCaption}>A GIFT FOR YOU</Text>
                <View style={styles.giftStamp}><Text style={styles.stampText}>W</Text></View>
              </View>
              <View style={[styles.giftIllustration, compact && styles.giftIllustrationCompact, shortScreen && styles.giftIllustrationShort]}>
                <View style={[styles.giftLid, compact && styles.giftLidCompact, shortScreen && styles.giftLidShort]} />
                <View style={[styles.giftBox, compact && styles.giftBoxCompact, shortScreen && styles.giftBoxShort]}>
                  <View style={[styles.giftRibbon, compact && styles.giftRibbonCompact, shortScreen && styles.giftRibbonShort]} />
                </View>
                <View style={[styles.giftBowLeft, compact && styles.giftBowLeftCompact, shortScreen && styles.giftBowLeftShort]} />
                <View style={[styles.giftBowRight, compact && styles.giftBowRightCompact, shortScreen && styles.giftBowRightShort]} />
              </View>
              <Text style={[styles.giftMessage, compact && styles.giftMessageCompact, shortScreen && styles.giftMessageShort]}>wrapped with{`\n`}a whole lot of love</Text>
              <View style={styles.giftFooter}>
                <Text style={styles.giftFrom}>JUST BECAUSE</Text>
                <Text style={styles.giftHeart}>♡</Text>
              </View>
            </View>
            {!shortScreen && (
              <View style={styles.floatingBadge}>
                <Text style={styles.floatingIcon}>✦</Text>
                <Text style={styles.floatingText}>little things,{`\n`}big feelings</Text>
              </View>
            )}
            <View style={[styles.yellowStar, compact && styles.yellowStarCompact]}><Text style={styles.starText}>✦</Text></View>
          </View>
        </View>

        {!shortScreen && (
          <View style={styles.footer}>
            <Text style={styles.footerText}>THOUGHTFUL BY NATURE</Text>
            <View style={styles.footerLine} />
            <Text style={styles.footerText}>JOYFULLY YOURS</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: {
    flex: 1,
    width: "100%",
    maxWidth: sizing.contentMaxWidth,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs
  },
  artHaloCompact: { width: "65%" },
  contentCompact: { paddingHorizontal: spacing.md },
  contentShort: { paddingTop: spacing.xxs, paddingBottom: spacing.xxs },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 58 },
  headerBadge: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border
  },
  headerBadgeText: { color: colors.purple, fontSize: typography.eyebrow, fontWeight: "800", letterSpacing: 0.8 },
  heroRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.xl, paddingVertical: spacing.md },
  heroCompact: { flexDirection: "column", alignItems: "stretch", justifyContent: "center", gap: spacing.xs, paddingVertical: spacing.xs },
  heroShort: { gap: 0 },
  copyColumn: { flex: 1, alignItems: "flex-start", paddingVertical: spacing.md },
  copyColumnCompact: { flex: 0, paddingVertical: 0 },
  eyebrowPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.yellowSoft,
    borderRadius: radii.pill,
    marginBottom: spacing.lg
  },
  eyebrowPillCompact: { marginBottom: spacing.sm, paddingVertical: spacing.xxs },
  eyebrowDot: { width: 8, height: 8, borderRadius: radii.pill, backgroundColor: colors.purple },
  eyebrow: { color: colors.purpleDeep, fontSize: typography.eyebrow, fontWeight: "900", letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: typography.display, lineHeight: 51, fontWeight: "900", letterSpacing: -2.4 },
  titleAccent: { color: colors.purple },
  titleItalic: { color: colors.purpleSecondary, fontStyle: "italic" },
  titleCompact: { fontSize: 40, lineHeight: 42, letterSpacing: -1.8 },
  titleShort: { fontSize: 35, lineHeight: 36 },
  copy: { maxWidth: 440, marginTop: spacing.md, marginBottom: spacing.lg, color: colors.textMuted, fontSize: 17, lineHeight: 26 },
  copyCompact: { maxWidth: 500, fontSize: 14, lineHeight: 20, marginTop: spacing.xs, marginBottom: spacing.sm },
  buttonWrap: { minWidth: 240 },
  arrow: { color: colors.purple, fontSize: 22, fontWeight: "700" },
  socialProof: { color: colors.textMuted, fontSize: 13, fontWeight: "600", marginTop: spacing.md },
  artColumn: { flex: 1, minHeight: 450, maxWidth: 480, width: "100%", alignItems: "center", justifyContent: "center" },
  artColumnCompact: { flex: undefined, minHeight: 230, maxWidth: undefined, alignSelf: "center" },
  artColumnShort: { minHeight: 172, maxHeight: 185, width: "100%" },
  artHalo: {
    position: "absolute",
    width: "90%",
    aspectRatio: 1,
    maxWidth: 420,
    borderRadius: radii.pill,
    backgroundColor: colors.yellow
  },
  giftCard: {
    zIndex: 1,
    width: "76%",
    maxWidth: 310,
    minHeight: 340,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.white,
    transform: [{ rotate: "-4deg" }],
    ...shadows.card
  },
  giftCardCompact: { minHeight: 250, width: "70%", padding: spacing.md },
  giftCardShort: { minHeight: 152, maxHeight: 164, width: "66%", padding: spacing.xs, borderRadius: radii.lg },
  giftTopline: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  giftCaption: { color: colors.purple, fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  giftStamp: { width: 30, height: 30, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center" },
  stampText: { color: colors.yellow, fontSize: 14, fontWeight: "900" },
  giftIllustration: { height: 174, alignItems: "center", justifyContent: "center", marginTop: spacing.md },
  giftIllustrationCompact: { height: 100, marginTop: spacing.xxs },
  giftIllustrationShort: { height: 44, marginTop: 0 },
  giftBox: { width: 136, height: 108, borderRadius: radii.md, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", marginTop: 32 },
  giftBoxCompact: { width: 100, height: 70, marginTop: 24 },
  giftBoxShort: { width: 58, height: 34, marginTop: 12, borderRadius: radii.sm },
  giftLid: { position: "absolute", zIndex: 1, top: 53, width: 154, height: 28, borderRadius: radii.sm, backgroundColor: colors.purpleSecondary },
  giftLidCompact: { top: 31, width: 114, height: 20 },
  giftLidShort: { top: 8, width: 68, height: 12, borderRadius: radii.sm },
  giftRibbon: { width: 22, height: "100%", backgroundColor: colors.yellow },
  giftRibbonCompact: { width: 16 },
  giftRibbonShort: { width: 10 },
  giftBowLeft: { position: "absolute", top: 30, left: "38%", width: 38, height: 28, borderWidth: 8, borderColor: colors.purpleSecondary, borderRadius: 24, transform: [{ rotate: "25deg" }] },
  giftBowRight: { position: "absolute", top: 30, right: "35%", width: 38, height: 28, borderWidth: 8, borderColor: colors.purple, borderRadius: 24, transform: [{ rotate: "-25deg" }] },
  giftBowLeftCompact: { top: 15, width: 29, height: 21, borderWidth: 6 },
  giftBowRightCompact: { top: 15, width: 29, height: 21, borderWidth: 6 },
  giftBowLeftShort: { top: 0, width: 21, height: 15, borderWidth: 4 },
  giftBowRightShort: { top: 0, width: 21, height: 15, borderWidth: 4 },
  giftMessage: { color: colors.text, textAlign: "center", fontSize: 21, lineHeight: 27, fontWeight: "800", marginTop: spacing.sm },
  giftMessageCompact: { fontSize: 14, lineHeight: 16, marginTop: 0 },
  giftMessageShort: { fontSize: 11, lineHeight: 12, marginTop: 0 },
  giftFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: spacing.md },
  giftFrom: { color: colors.textMuted, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  giftHeart: { color: colors.purple, fontSize: 23, fontWeight: "800" },
  floatingBadge: {
    position: "absolute",
    zIndex: 2,
    left: 0,
    bottom: 55,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    ...shadows.card
  },
  floatingIcon: { color: colors.purple, fontSize: 24, fontWeight: "900" },
  floatingText: { color: colors.text, fontSize: 12, fontWeight: "800", lineHeight: 16 },
  yellowStar: { position: "absolute", top: 42, right: 24, width: 48, height: 48, borderRadius: radii.pill, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center" },
  yellowStarCompact: { top: 12, right: "12%", width: 34, height: 34 },
  starText: { color: colors.yellow, fontSize: 25, fontWeight: "900" },
  footer: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  footerText: { color: colors.textMuted, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  footerLine: { flex: 1, height: 1, backgroundColor: colors.border }
});
