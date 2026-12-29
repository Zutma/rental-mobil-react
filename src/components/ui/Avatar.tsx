import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { LOGO_IMAGE } from "@/constants/images";
import { colors, font, radius } from "@/constants/theme";
import { initials } from "@/domain/format";

import { AppText } from "./AppText";

export function Avatar({
  name,
  size = 44,
  tone = "tint",
}: {
  name: string;
  size?: number;
  tone?: "tint" | "primary" | "dark" | "neutral";
}) {
  const palette = {
    tint: { bg: colors.tint, fg: colors.primaryDark },
    primary: { bg: colors.primary, fg: colors.text },
    dark: { bg: colors.text, fg: "#FFFFFF" },
    neutral: { bg: colors.surfaceWarm, fg: colors.muted },
  }[tone];

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bg,
        },
      ]}
    >
      <AppText
        style={{
          fontFamily: font.bold,
          fontSize: Math.round(size * 0.34),
          lineHeight: Math.round(size * 0.46),
          color: palette.fg,
        }}
      >
        {initials(name)}
      </AppText>
    </View>
  );
}

export function BusinessLogo({
  uri,
  size = 48,
}: {
  uri?: string;
  size?: number;
}) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius.md }}
        contentFit="cover"
      />
    );
  }
  return (
    <Image
      source={LOGO_IMAGE}
      style={{ width: size, height: size, borderRadius: radius.md }}
      contentFit="contain"
    />
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
});
