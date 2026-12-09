import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, sizing, spacing } from "../theme/tokens";

interface ActionButtonProps {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: "yellow" | "purple" | "outline";
  trailing?: ReactNode;
}

export default function ActionButton({
  label,
  onPress,
  disabled = false,
  variant = "yellow",
  trailing
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "yellow" && styles.yellow,
        variant === "purple" && styles.purple,
        variant === "outline" && styles.outline,
        pressed && styles.pressed,
        disabled && styles.disabled
      ]}
    >
      <Text style={[styles.label, variant === "purple" && styles.labelLight]}>{label}</Text>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: sizing.buttonHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  yellow: { backgroundColor: colors.yellow },
  purple: { backgroundColor: colors.purple },
  outline: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.purpleDeep, fontSize: 16, fontWeight: "800" },
  labelLight: { color: colors.white },
  trailing: { position: "absolute", right: spacing.lg },
  pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.6 }
});
