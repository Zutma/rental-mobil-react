import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { CAR_PHOTOS } from "@/constants/images";
import { colors, radius } from "@/constants/theme";
import type { Car } from "@/domain/types";

import { AppText } from "./ui/AppText";

export function resolveCarPhotoSource(
  car: Pick<Car, "photoKey" | "photoUri" | "photos">,
): number | { uri: string } | null {
  const uri = car.photoUri ?? car.photos?.[0];
  if (uri && !uri.startsWith("sample://")) return { uri };
  if (car.photoKey && CAR_PHOTOS[car.photoKey]) return CAR_PHOTOS[car.photoKey];
  if (car.photos) {
    const real = car.photos.find((p) => !p.startsWith("sample://"));
    if (real) return { uri: real };
  }
  return null;
}

export function CarPhoto({
  car,
  height = 168,
  style,
  rounded = radius.lg,
  contentFit = "cover",
}: {
  car: Pick<Car, "photoKey" | "photoUri" | "photos" | "brand" | "model">;
  height?: number;
  style?: StyleProp<ViewStyle>;
  rounded?: number;
  contentFit?: "cover" | "contain";
}) {
  const source = resolveCarPhotoSource(car);

  if (source) {
    return (
      <View style={[styles.wrap, { height, borderRadius: rounded }, style]}>
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={120}
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, styles.placeholder, { height, borderRadius: rounded }, style]}>
      <View style={styles.placeholderIcon}>
        <Ionicons name="car-sport" size={32} color={colors.primaryDark} />
      </View>
      <AppText variant="label" color={colors.primaryDark} style={{ marginTop: 8 }}>
        {car.brand} {car.model}
      </AppText>
      <AppText variant="tiny" color={colors.muted}>
        Foto kendaraan belum ditambahkan
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1ECE4",
    gap: 2,
  },
  placeholderIcon: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
});
