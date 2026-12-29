import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { colors, font, radius } from "@/constants/theme";

import { AppText } from "./AppText";

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 10,
  suffix = "",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - step))}
        accessibilityRole="button"
        accessibilityLabel="Kurangi"
        style={styles.stepBtn}
      >
        <Ionicons name="remove" size={18} color={colors.text} />
      </Pressable>
      <AppText variant="title" style={{ minWidth: 62, textAlign: "center" }}>
        {value}
        {suffix}
      </AppText>
      <Pressable
        onPress={() => onChange(Math.min(max, value + step))}
        accessibilityRole="button"
        accessibilityLabel="Tambah"
        style={styles.stepBtn}
      >
        <Ionicons name="add" size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

export function FuelBar({ percent }: { percent: number }) {
  const color =
    percent > 50 ? colors.success : percent > 25 ? colors.warning : colors.danger;
  return (
    <View style={styles.fuelTrack}>
      <View
        style={[
          styles.fuelFill,
          { width: `${Math.max(4, Math.min(100, percent))}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

export function NumericField({
  label,
  value,
  onChange,
  suffix,
  placeholder,
  error,
  required,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <AppText variant="label" style={{ marginLeft: 2 }}>
        {label}
        {required ? <AppText variant="label" color={colors.danger}> *</AppText> : null}
      </AppText>
      <View style={[styles.numField, error ? { borderColor: colors.danger } : null]}>
        <TextInput
          value={value === 0 ? "" : String(value)}
          onChangeText={(text) => {
            const digits = text.replace(/[^\d]/g, "");
            onChange(digits ? Number(digits) : 0);
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.subtle}
          keyboardType="number-pad"
          selectionColor={colors.primary}
          style={styles.numInput}
        />
        {suffix ? (
          <AppText variant="small" color={colors.muted}>
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={{ marginLeft: 2 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  fuelTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  fuelFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  numField: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 6,
  },
  numInput: {
    flex: 1,
    fontFamily: font.semibold,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
});
