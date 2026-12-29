import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";

import { AppText } from "./AppText";
import { Button } from "./Button";
import { IconBox, type IconName } from "./Layout";

export function EmptyState({
  icon = "car-outline",
  title,
  description,
  actionLabel,
  onAction,
  tone = "tint",
}: {
  icon?: IconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "tint" | "neutral";
}) {
  return (
    <View style={styles.empty}>
      <IconBox name={icon} size={64} iconSize={30} tone={tone} />
      <AppText variant="h3" align="center" style={{ marginTop: 14 }}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="small" color={colors.muted} align="center" style={{ marginTop: 4 }}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          icon="add"
          fullWidth={false}
          style={{ marginTop: 16, paddingHorizontal: 22 }}
        />
      ) : null}
    </View>
  );
}

export function EmptyInline({ text }: { text: string }) {
  return (
    <View style={styles.inline}>
      <Ionicons name="information-circle-outline" size={17} color={colors.muted} />
      <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    paddingVertical: 36,
    paddingHorizontal: 24,
  },
  inline: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingVertical: 8,
  },
});
