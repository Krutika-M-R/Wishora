import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import BrandMark from "./components/BrandMark";
import { colors, spacing } from "./theme/tokens";

export default function App() {
  return (
    <View style={styles.container}>
      <BrandMark />
      <Text style={styles.tagline}>A little joy, wrapped up.</Text>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md
  },
  tagline: { color: colors.textMuted, fontSize: 15, fontWeight: "600" }
});
