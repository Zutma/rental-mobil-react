import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { SAMPLE_PHOTO } from "@/constants/images";
import { colors, radius } from "@/constants/theme";

import { AppText } from "./AppText";
import { useToast } from "./Toast";

export function PhotoPicker({
  photos,
  onChange,
  max = 4,
  allowSample = false,
  label,
  hint,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  max?: number;
  allowSample?: boolean;
  label?: string;
  hint?: string;
}) {
  const toast = useToast();

  const addUris = (uris: string[]) => {
    const merged = [...photos];
    for (const uri of uris) {
      if (merged.length >= max) break;
      if (!merged.includes(uri)) merged.push(uri);
    }
    onChange(merged);
  };

  const pickFromLibrary = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show("Izin galeri diperlukan untuk memilih foto.", "error");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.45,
        allowsMultipleSelection: max - photos.length > 1,
        selectionLimit: max - photos.length,
      });
      if (!result.canceled && result.assets?.length) {
        addUris(result.assets.map((a) => a.uri));
      }
    } catch {
      toast.show("Gagal membuka galeri. Coba lagi.", "error");
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        toast.show("Izin kamera diperlukan untuk memotret.", "error");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.45,
      });
      if (!result.canceled && result.assets?.length) {
        addUris(result.assets.map((a) => a.uri));
      }
    } catch {
      toast.show("Kamera tidak tersedia. Gunakan galeri.", "error");
    }
  };

  const addSample = () => {
    const existingSamples = photos.filter((p) => p.startsWith("sample://")).length;
    const next = existingSamples === 0 ? SAMPLE_PHOTO : `sample://foto-${existingSamples + 1}`;
    addUris([next]);
  };

  return (
    <View style={{ gap: 8 }}>
      {label ? (
        <AppText variant="label" style={{ marginLeft: 2 }}>
          {label}
        </AppText>
      ) : null}
      {photos.length > 0 ? (
        <View style={styles.grid}>
          {photos.map((uri, index) => (
            <View key={`${uri}-${index}`} style={styles.thumbWrap}>
              {uri.startsWith("sample://") ? (
                <View style={styles.sample}>
                  <Ionicons name="car-sport-outline" size={26} color={colors.primaryDark} />
                  <AppText variant="tiny" color={colors.primaryDark}>
                    Foto contoh
                  </AppText>
                </View>
              ) : (
                <Image source={{ uri }} style={styles.thumb} contentFit="cover" />
              )}
              <Pressable
                onPress={() => onChange(photos.filter((_, i) => i !== index))}
                style={styles.remove}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Hapus foto ${index + 1}`}
              >
                <Ionicons name="close" size={13} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {photos.length < max ? (
        <View style={styles.actions}>
          <Pressable
            onPress={pickFromLibrary}
            style={styles.actionBtn}
            accessibilityRole="button"
            accessibilityLabel="Pilih dari galeri"
          >
            <Ionicons name="images-outline" size={18} color={colors.primaryDark} />
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Galeri
            </AppText>
          </Pressable>
          {Platform.OS !== "web" ? (
            <Pressable
              onPress={takePhoto}
              style={styles.actionBtn}
              accessibilityRole="button"
              accessibilityLabel="Ambil foto"
            >
              <Ionicons name="camera-outline" size={18} color={colors.primaryDark} />
              <AppText variant="smallStrong" color={colors.primaryDark}>
                Kamera
              </AppText>
            </Pressable>
          ) : null}
          {allowSample ? (
            <Pressable
              onPress={addSample}
              style={[styles.actionBtn, { backgroundColor: colors.surfaceWarm }]}
              accessibilityRole="button"
              accessibilityLabel="Pakai foto contoh"
            >
              <Ionicons name="sparkles-outline" size={17} color={colors.muted} />
              <AppText variant="smallStrong" color={colors.muted}>
                Foto contoh
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <AppText variant="caption" color={colors.muted} style={{ marginLeft: 2 }}>
        {hint ?? `${photos.length} dari ${max} foto dipilih`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  thumbWrap: {
    width: 82,
    height: 72,
    borderRadius: radius.sm + 2,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  sample: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  remove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(31,35,40,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    height: 38,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.tint,
  },
});
