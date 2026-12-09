import { StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing } from "../theme/tokens";

export default function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.row} accessibilityLabel="Wishora">
      <View style={[styles.gift, compact && styles.giftCompact]}>
        <View style={styles.ribbonVertical} />
        <View style={styles.ribbonHorizontal} />
        <View style={styles.bowLeft} />
        <View style={styles.bowRight} />
      </View>
      <Text style={[styles.name, compact && styles.nameCompact]}>wishora</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  gift: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.purple,
    alignItems: "center",
    justifyContent: "center"
  },
  giftCompact: { width: 34, height: 34, borderRadius: radii.sm },
  ribbonVertical: { position: "absolute", width: 6, height: 25, borderRadius: radii.pill, backgroundColor: colors.yellow },
  ribbonHorizontal: { position: "absolute", width: 25, height: 6, borderRadius: radii.pill, backgroundColor: colors.yellow },
  bowLeft: {
    position: "absolute",
    top: 7,
    left: 9,
    width: 10,
    height: 7,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.yellow,
    transform: [{ rotate: "-25deg" }]
  },
  bowRight: {
    position: "absolute",
    top: 7,
    right: 9,
    width: 10,
    height: 7,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.yellow,
    transform: [{ rotate: "25deg" }]
  },
  name: { color: colors.purple, fontSize: 24, fontWeight: "900", letterSpacing: -1 },
  nameCompact: { fontSize: 20 }
});
