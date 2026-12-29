import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { formatDateShort } from "@/domain/format";

import { AppText } from "./AppText";
import { BottomSheet } from "./BottomSheet";
import { Calendar } from "./Calendar";

export function DateField({
  label,
  value,
  onChange,
  placeholder = "Pilih tanggal",
  error,
  required,
  minDate,
  maxDate,
  clearable = false,
  containerStyle,
}: {
  label?: string;
  value?: string;
  onChange: (iso: string | undefined) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  minDate?: string | Date;
  maxDate?: string | Date;
  clearable?: boolean;
  containerStyle?: object;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <AppText variant="label" style={{ marginLeft: 2 }}>
          {label}
          {required ? <AppText variant="label" color={colors.danger}> *</AppText> : null}
        </AppText>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${value ? formatDateShort(value) : "belum dipilih"}` : placeholder}
        style={[
          styles.field,
          open ? { borderColor: colors.primary } : null,
          error ? { borderColor: colors.danger } : null,
        ]}
      >
        <AppText
          variant="body"
          color={value ? colors.text : colors.subtle}
          style={{ flex: 1 }}
          numberOfLines={1}
        >
          {value ? formatDateShort(value) : placeholder}
        </AppText>
        {value && clearable ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onChange(undefined);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Kosongkan tanggal"
          >
            <Ionicons name="close-circle" size={18} color={colors.subtle} />
          </Pressable>
        ) : null}
        <Ionicons name="calendar-outline" size={18} color={colors.muted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={{ marginLeft: 2 }}>
          {error}
        </AppText>
      ) : null}

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? "Pilih Tanggal"}
        subtitle="Pilih satu tanggal dari kalender"
        maxHeight="82%"
      >
        <Calendar
          selectedStart={value}
          onSelectDate={(date) => {
            const iso = new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              12,
              0,
              0,
            ).toISOString();
            onChange(iso);
            setOpen(false);
          }}
          minDate={minDate}
          maxDate={maxDate}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
    flex: 1,
  },
  field: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
});
