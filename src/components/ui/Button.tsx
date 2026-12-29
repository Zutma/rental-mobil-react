import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/constants/theme";
import type { IconName } from "./Layout";
import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "dark" | "success";
type Size = "sm" | "md" | "lg";

const palette: Record<Variant, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: colors.primary, fg: colors.text, pressed: colors.primaryPressed },
  secondary: { bg: colors.tint, fg: colors.primaryDark, pressed: colors.tintStrong },
  outline: { bg: colors.surface, fg: colors.text, border: colors.borderStrong, pressed: colors.surfaceWarm },
  ghost: { bg: "transparent", fg: colors.text, pressed: colors.surfaceWarm },
  danger: { bg: colors.danger, fg: "#FFFFFF", pressed: "#B91C1C" },
  dark: { bg: colors.text, fg: "#FFFFFF", pressed: "#33383E" },
  success: { bg: colors.success, fg: "#FFFFFF", pressed: "#166534" },
};

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  disabled = false,
  loading = false,
  fullWidth = true,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const p = palette[variant];
  const height = size === "lg" ? 52 : size === "sm" ? 38 : 46;
  const fontVariant = size === "lg" ? "title" : "bodyStrong";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: disabled ? colors.borderStrong : pressed ? p.pressed : p.bg,
          borderColor: p.border ?? (disabled ? colors.borderStrong : "transparent"),
          borderWidth: p.border || disabled ? 1 : 0,
          opacity: disabled ? 0.75 : 1,
          width: fullWidth ? "100%" : undefined,
          paddingHorizontal: size === "sm" ? 12 : 18,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={p.fg} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={size === "sm" ? 16 : 19}
              color={disabled ? colors.subtle : p.fg}
            />
          ) : null}
          <AppText
            variant={fontVariant}
            color={disabled ? colors.subtle : p.fg}
            numberOfLines={1}
          >
            {label}
          </AppText>
          {iconRight ? (
            <Ionicons
              name={iconRight}
              size={size === "sm" ? 16 : 19}
              color={disabled ? colors.subtle : p.fg}
            />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  tone = "outline",
  size = 40,
  accessibilityLabel,
  disabled = false,
}: {
  icon: IconName;
  onPress?: () => void;
  tone?: "outline" | "primary" | "tint" | "ghost" | "dark";
  size?: number;
  accessibilityLabel: string;
  disabled?: boolean;
}) {
  const toneStyle = {
    outline: { bg: colors.surface, fg: colors.text, border: colors.borderStrong },
    primary: { bg: colors.primary, fg: colors.text, border: "transparent" },
    tint: { bg: colors.tint, fg: colors.primaryDark, border: "transparent" },
    ghost: { bg: "transparent", fg: colors.text, border: "transparent" },
    dark: { bg: colors.text, fg: "#FFFFFF", border: "transparent" },
  }[tone];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: toneStyle.bg,
          borderColor: toneStyle.border,
          borderWidth: 1,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        },
      ]}
    >
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={toneStyle.fg} />
    </Pressable>
  );
}

export function LinkButton({
  label,
  onPress,
  icon,
  color = colors.primaryDark,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={styles.link}
      hitSlop={6}
    >
      {icon ? <Ionicons name={icon} size={15} color={color} /> : null}
      <AppText variant="smallStrong" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.md,
  },
  iconButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
  },
});
