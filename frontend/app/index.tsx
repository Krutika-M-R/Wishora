import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { colors, radii, spacing, typography } from "../theme/tokens";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../stores/auth-store";
import { AUTHENTICATION_ENABLED } from "../config/feature-flags";

export default function SplashScreen() {
  const [minimumDurationElapsed, setMinimumDurationElapsed] = useState(false);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const token = useAuthStore((state) => state.accessToken);
  const hydrationError = useAuthStore((state) => state.hydrationError);
  const initializeSession = useAuthStore((state) => state.initializeSession);

  useEffect(() => {
    const timeout = setTimeout(() => setMinimumDurationElapsed(true), 4000);
    return () => clearTimeout(timeout);
  }, []);

  if (minimumDurationElapsed && !AUTHENTICATION_ENABLED) {
    return <Redirect href="/(tabs)" />;
  }

  if (minimumDurationElapsed && isHydrated && !hydrationError) {
    return <Redirect href={token ? "/(tabs)" : "/auth"} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.brandStage} accessibilityLabel="Wishora">
        <Text style={styles.wordmark}>wishora</Text>
      </View>
      <Text style={styles.tagline}>Some wishes are meant to be shared</Text>
      {minimumDurationElapsed && isHydrated && hydrationError
        ? <>
          <Text style={styles.errorText}>{hydrationError}</Text>
          <Pressable accessibilityRole="button" onPress={() => void initializeSession()} style={styles.retryButton}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </>
        : <ActivityIndicator color={colors.yellow} style={styles.loader} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    backgroundColor: colors.purple
  },
  brandStage: { minHeight: 100, alignItems: "center", justifyContent: "center" },
  wordmark: { color: colors.white, fontFamily: "serif", fontSize: typography.display + 12, fontWeight: "800", letterSpacing: -1.5 },
  tagline: { color: colors.purpleOnColor, fontFamily: "serif", fontSize: 20, fontStyle: "italic", fontWeight: "600", textAlign: "center", marginTop: spacing.sm },
  loader: { marginTop: spacing.xl },
  errorText: { color: colors.white, fontSize: 13, textAlign: "center", marginTop: spacing.lg },
  retryButton: { backgroundColor: colors.yellow, borderRadius: radii.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.md },
  retryText: { color: colors.purpleDeep, fontSize: 13, fontWeight: "900" }
});
