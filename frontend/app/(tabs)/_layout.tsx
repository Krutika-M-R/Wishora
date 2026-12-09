import { Redirect, Tabs, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useState } from "react";
import { useAuthStore } from "../../stores/auth-store";
import { colors, radii, spacing } from "../../theme/tokens";
import { AUTHENTICATION_ENABLED } from "../../config/feature-flags";

const tabIcons: Record<string, string> = {
  index: "⌂",
  occasions: "✦",
  discover: "⌕",
  profile: "○"
};

export default function TabsLayout() {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [actionsOpen, setActionsOpen] = useState(false);

  if (AUTHENTICATION_ENABLED && !isHydrated) {
    return null;
  }

  if (AUTHENTICATION_ENABLED && !accessToken) {
    return <Redirect href="/auth" />;
  }

  return (
    <View style={styles.container}>
      <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700", marginBottom: spacing.xxs },
        tabBarItemStyle: { paddingTop: spacing.xs },
        tabBarStyle: {
          height: 72,
          paddingBottom: spacing.xs,
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 8
        },
        tabBarIcon: ({ focused, color }) => (
          <View
            style={{
              width: 34,
              height: 30,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radii.pill,
              backgroundColor: focused ? colors.yellow : "transparent"
            }}
          >
            <Text accessibilityElementsHidden style={{ color, fontSize: 22, fontWeight: "800", lineHeight: 26 }}>
              {tabIcons[route.name] ?? "•"}
            </Text>
          </View>
        )
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="occasions" options={{ title: "Occasions" }} />
      <Tabs.Screen
        name="wishlists"
        options={{
          title: "",
          tabBarLabel: () => null,
          tabBarIcon: () => null,
          tabBarButton: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={actionsOpen ? "Close quick actions" : "Open quick actions"}
              accessibilityState={{ expanded: actionsOpen }}
              onPress={() => setActionsOpen((open) => !open)}
              style={({ pressed }) => [styles.centerActionSlot, pressed && styles.fabPressed]}
            >
              <View style={styles.fab}>
                <Text style={styles.fabText}>{actionsOpen ? "×" : "+"}</Text>
              </View>
            </Pressable>
          )
        }}
      />
      <Tabs.Screen name="discover" options={{ title: "Discover" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
      {actionsOpen ? (
        <View style={styles.actionMenu}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setActionsOpen(false);
              router.push("/(tabs)/discover");
            }}
            style={({ pressed }) => [styles.actionItem, pressed && styles.actionPressed]}
          >
            <View style={styles.actionIcon}><Text style={styles.actionIconText}>↗</Text></View>
            <Text style={styles.actionLabel}>Send a gift</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setActionsOpen(false);
              router.push("/occasion-create");
            }}
            style={({ pressed }) => [styles.actionItem, pressed && styles.actionPressed]}
          >
            <View style={styles.actionIcon}><Text style={styles.actionIconText}>▦</Text></View>
            <Text style={styles.actionLabel}>Add occasion</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setActionsOpen(false);
              router.push("/(tabs)/wishlists?create=1");
            }}
            style={({ pressed }) => [styles.actionItem, pressed && styles.actionPressed]}
          >
            <View style={styles.actionIcon}><Text style={styles.actionIconText}>☷</Text></View>
            <Text style={styles.actionLabel}>New wishlist</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerActionSlot: { flex: 1, alignItems: "center", justifyContent: "center" },
  fab: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: colors.purple,
    borderWidth: 3,
    borderColor: colors.white,
    elevation: 10,
    shadowColor: colors.purpleDeep,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 }
  },
  fabText: { color: colors.white, fontSize: 36, lineHeight: 40, fontWeight: "500", marginTop: -2 },
  fabPressed: { opacity: 0.82, transform: [{ scale: 0.95 }] },
  actionMenu: {
    position: "absolute",
    right: spacing.lg,
    bottom: 80,
    width: 210,
    padding: spacing.xs,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 10,
    shadowColor: colors.purpleDeep,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 }
  },
  actionItem: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.xs, borderRadius: radii.md },
  actionPressed: { backgroundColor: colors.purpleSoft },
  actionIcon: { width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: radii.sm, backgroundColor: colors.purpleTint },
  actionIconText: { color: colors.purple, fontSize: 18, fontWeight: "900" },
  actionLabel: { color: colors.purpleDeep, fontSize: 13, fontWeight: "800" }
});
