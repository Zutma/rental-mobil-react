import { ScrollView, StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";

import { AppText } from "./AppText";

export function ChipBar<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  style?: object;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, style]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <View
            key={option.value}
            accessible
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onStartShouldSetResponder={() => true}
            onResponderRelease={() => onChange(option.value)}
            style={[styles.chip, active ? styles.chipActive : null]}
          >
            <AppText
              variant="smallStrong"
              color={active ? colors.text : colors.muted}
            >
              {option.label}
              {typeof option.count === "number" ? ` · ${option.count}` : ""}
            </AppText>
          </View>
        );
      })}
    </ScrollView>
  );
}

export function TabsBar<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.tabsWrap}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <View
            key={option.value}
            accessible
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onStartShouldSetResponder={() => true}
            onResponderRelease={() => onChange(option.value)}
            style={[styles.tab, active ? styles.tabActive : null]}
          >
            <AppText
              variant="smallStrong"
              color={active ? colors.primaryDark : colors.muted}
              numberOfLines={1}
            >
              {option.label}
              {typeof option.count === "number" ? ` (${option.count})` : ""}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** Simple single-select option grid used across forms. */
export function OptionSelect<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.optionGrid}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <View
            key={option.value}
            accessible
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onStartShouldSetResponder={() => true}
            onResponderRelease={() => onChange(option.value)}
            style={[styles.option, active ? styles.optionActive : null]}
          >
            <AppText variant="smallStrong" color={active ? colors.primaryDark : colors.text}>
              {option.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingRight: 20,
  },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabsWrap: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 2,
  },
  tab: {
    flex: 1,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    paddingHorizontal: 4,
  },
  tabActive: {
    backgroundColor: colors.tint,
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  option: {
    minHeight: 38,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  optionActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
});
