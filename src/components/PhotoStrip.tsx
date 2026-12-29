import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { ScrollView, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";

import { AppText } from "./ui/AppText";

/** Menampilkan deretan foto dokumen/check-out/check-in; URI `sample://` dirender sebagai kotak contoh. */
export function PhotoStrip({
  photos,
  size = 64,
}: {
  photos: string[];
  size?: number;
}) {
  if (photos.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {photos.map((uri, index) => (
        <View
          key={`${uri}-${index}`}
          style={[styles.thumb, { width: size, height: size, borderRadius: radius.sm + 2 }]}
        >
          {uri.startsWith("sample://") ? (
            <View style={styles.sample}>
              <Ionicons name="car-sport-outline" size={Math.round(size * 0.38)} color={colors.primaryDark} />
              <AppText variant="tiny" color={colors.primaryDark}>
                Foto contoh
              </AppText>
            </View>
          ) : (
            <Image
              source={{ uri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={150}
            />
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  thumb: {
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sample: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: colors.tint,
  },
});
