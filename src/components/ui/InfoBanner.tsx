import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/constants/theme";
import type { IconName } from "./Layout";
import { AppText } from "./AppText";

export type BannerTone = "primary" | "info" | "warning" | "success" | "danger" | "neutral";

const palettes: Record<BannerTone, { bg: string; fg: string; icon: string }> = {
  primary: { bg: colors.tint, fg: colors.primaryDark, icon: "car-sport-outline" },
  info: { bg: colors.infoBg, fg: colors.info, icon: "information-circle-outline" },
  warning: { bg: colors.warningBg, fg: colors.warning, icon: "alert-circle-outline" },
  success: { bg: colors.successBg, fg: colors.success, icon: "checkmark-circle-outline" },
  danger: { bg: colors.dangerBg, fg: colors.danger, icon: "alert-circle-outline" },
  neutral: { bg: colors.surfaceWarm, fg: colors.muted, icon: "information-circle-outline" },
};

export function InfoBanner({
  tone = "info",
  icon,
  title,
  message,
  right,
  style,
}: {
  tone?: BannerTone;
  icon?: IconName;
  title?: string;
  message: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const p = palettes[tone];
  return (
    <View style={[styles.banner, { backgroundColor: p.bg }, style]}>
      <Ionicons name={icon ?? (p.icon as IconName)} size={19} color={p.fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? (
          <AppText variant="smallStrong" color={p.fg}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="caption" color={p.fg}>
          {message}
        </AppText>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    padding: 12,
    borderRadius: radius.md,
  },
});
