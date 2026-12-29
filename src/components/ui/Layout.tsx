import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/constants/theme";

import { AppText } from "./AppText";

export type IconName = ComponentProps<typeof Ionicons>["name"];

export function IconBox({
  name,
  size = 40,
  iconSize = 20,
  tone = "tint",
  style,
}: {
  name: IconName;
  size?: number;
  iconSize?: number;
  tone?: "tint" | "primary" | "neutral" | "success" | "warning" | "danger" | "info" | "white";
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    tint: { bg: colors.tint, fg: colors.primaryDark },
    primary: { bg: colors.primary, fg: colors.text },
    neutral: { bg: colors.surfaceWarm, fg: colors.muted },
    success: { bg: colors.successBg, fg: colors.success },
    warning: { bg: colors.warningBg, fg: colors.warning },
    danger: { bg: colors.dangerBg, fg: colors.danger },
    info: { bg: colors.infoBg, fg: colors.info },
    white: { bg: colors.surface, fg: colors.text },
  }[tone];

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: Math.min(14, size / 2.8),
          backgroundColor: palette.bg,
        },
        style,
      ]}
    >
      <Ionicons name={name} size={iconSize} color={palette.fg} />
    </View>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
  style,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionTitle, style]}>
      <AppText variant="h3">{title}</AppText>
      {action ? (
        <AppText
          variant="smallStrong"
          color={colors.primaryDark}
          onPress={onAction}
          accessibilityRole="button"
        >
          {action}
        </AppText>
      ) : null}
    </View>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  right,
  onPress,
  showChevron = true,
  danger = false,
  last = false,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <View>
      <View
        style={styles.row}
        accessible
        accessibilityRole={onPress ? "button" : undefined}
        onStartShouldSetResponder={() => Boolean(onPress)}
        onResponderRelease={() => onPress?.()}
      >
        {icon}
        <View style={styles.flex}>
          <AppText variant="title" color={danger ? colors.danger : colors.text}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
        {showChevron ? (
          <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
        ) : null}
      </View>
      {!last ? <View style={styles.divider} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1 },
  sectionTitle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    minHeight: 60,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 52,
  },
});
