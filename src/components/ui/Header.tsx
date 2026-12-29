import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "@/constants/theme";

import { AppText } from "./AppText";
import { IconButton } from "./Button";

export function AppHeader({
  title,
  subtitle,
  onBack,
  showBack = true,
  right,
  transparent = false,
  backIcon = "arrow-back",
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  right?: ReactNode;
  transparent?: boolean;
  backIcon?: "arrow-back" | "close";
}) {
  const handleBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace("/beranda");
  };

  return (
    <View style={[styles.header, transparent ? styles.transparent : null]}>
      {showBack ? (
        <IconButton
          icon={backIcon}
          onPress={handleBack}
          accessibilityLabel="Kembali"
        />
      ) : null}
      <View style={styles.titleWrap}>
        <AppText variant="h2" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.muted} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

export function TopBarBrand({ right }: { right?: ReactNode }) {
  return (
    <View style={styles.brandRow}>
      <View style={styles.brandLeft}>
        <View style={styles.brandIcon}>
          <Ionicons name="car-sport" size={20} color={colors.text} />
        </View>
        <AppText variant="h2">RentalKu</AppText>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 10,
  },
  transparent: {
    backgroundColor: "transparent",
  },
  titleWrap: {
    flex: 1,
    gap: 1,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
