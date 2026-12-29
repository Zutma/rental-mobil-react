import { StyleSheet, View } from "react-native";

import { colors, radius, statusTones } from "@/constants/theme";
import {
  BOOKING_STATUS_LABEL,
  CAR_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/domain/labels";
import type {
  BookingStatus as BookingStatusType,
  CarStatus as CarStatusType,
  PaymentStatus as PaymentStatusType,
} from "@/domain/types";

import { AppText } from "./AppText";

export type BadgeTone =
  | "neutral"
  | "muted"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "purple";

const tones: Record<BadgeTone, { bg: string; fg: string }> = {
  neutral: { bg: "#EEF0F2", fg: colors.muted },
  muted: { bg: colors.surfaceWarm, fg: colors.muted },
  primary: { bg: colors.tint, fg: colors.primaryDark },
  success: { bg: colors.successBg, fg: colors.success },
  warning: { bg: colors.warningBg, fg: colors.warning },
  danger: { bg: colors.dangerBg, fg: colors.danger },
  info: { bg: colors.infoBg, fg: colors.info },
  purple: { bg: colors.purpleBg, fg: colors.purple },
};

export function Badge({
  label,
  tone = "neutral",
  icon,
  size = "md",
}: {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  size?: "sm" | "md";
}) {
  const t = tones[tone];
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: t.bg,
          paddingVertical: size === "sm" ? 2 : 4,
          paddingHorizontal: size === "sm" ? 7 : 9,
        },
      ]}
    >
      {icon}
      <AppText variant="tiny" weight="semibold" color={t.fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export function CarStatusBadge({ status, size = "md" }: { status: CarStatusType; size?: "sm" | "md" }) {
  return <Badge label={CAR_STATUS_LABEL[status]} tone="neutral" size={size} />;
}

/** Colored status badges using exact palette from statusTones. */
export function StatusPill({
  label,
  bg,
  fg,
  size = "md",
}: {
  label: string;
  bg: string;
  fg: string;
  size?: "sm" | "md";
}) {
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          paddingVertical: size === "sm" ? 2 : 4,
          paddingHorizontal: size === "sm" ? 7 : 9,
        },
      ]}
    >
      <AppText variant="tiny" weight="semibold" color={fg} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

export function CarStatus({ status, size = "md" }: { status: CarStatusType; size?: "sm" | "md" }) {
  const t = statusTones.car[status];
  return <StatusPill label={CAR_STATUS_LABEL[status]} bg={t.bg} fg={t.fg} size={size} />;
}

export function BookingStatus({ status, size = "md" }: { status: BookingStatusType; size?: "sm" | "md" }) {
  const t = statusTones.booking[status];
  return <StatusPill label={BOOKING_STATUS_LABEL[status]} bg={t.bg} fg={t.fg} size={size} />;
}

export function PaymentStatus({ status, size = "md" }: { status: PaymentStatusType; size?: "sm" | "md" }) {
  const t = statusTones.payment[status];
  return <StatusPill label={PAYMENT_STATUS_LABEL[status]} bg={t.bg} fg={t.fg} size={size} />;
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
});
