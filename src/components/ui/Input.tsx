import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, font, radius } from "@/constants/theme";
import type { IconName } from "./Layout";
import { AppText } from "./AppText";

export interface InputProps extends Omit<TextInputProps, "style"> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: IconName;
  right?: React.ReactNode;
  prefix?: string;
  required?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  multiline?: boolean;
}

export function Input({
  label,
  error,
  hint,
  icon,
  right,
  prefix,
  required,
  containerStyle,
  multiline,
  secureTextEntry,
  editable = true,
  onFocus,
  onBlur,
  value,
  ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <AppText variant="label" color={colors.text} style={styles.label}>
          {label}
          {required ? <AppText variant="label" color={colors.danger}> *</AppText> : null}
        </AppText>
      ) : null}
      <View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : null,
          focused ? styles.fieldFocused : null,
          error ? styles.fieldError : null,
          !editable ? styles.fieldDisabled : null,
        ]}
      >
        {icon ? <Ionicons name={icon} size={18} color={focused ? colors.primaryDark : colors.muted} /> : null}
        {prefix ? (
          <AppText variant="bodyStrong" color={colors.muted}>
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          {...rest}
          value={value}
          editable={editable}
          secureTextEntry={hidden}
          multiline={multiline}
          placeholderTextColor={colors.subtle}
          selectionColor={colors.primary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            !editable ? { color: colors.muted } : null,
          ]}
          underlineColorAndroid="transparent"
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Tampilkan kata sandi" : "Sembunyikan kata sandi"}
          >
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={19} color={colors.muted} />
          </Pressable>
        ) : (
          right
        )}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.helper}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.muted} style={styles.helper}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Cari...",
  onClear,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        selectionColor={colors.primary}
        style={styles.searchInput}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => {
            onChangeText("");
            onClear?.();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Hapus pencarian"
        >
          <Ionicons name="close-circle" size={18} color={colors.subtle} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
    width: "100%",
  },
  label: {
    marginLeft: 2,
  },
  field: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 13,
  },
  fieldMultiline: {
    alignItems: "flex-start",
    paddingVertical: 11,
    minHeight: 96,
  },
  fieldFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  fieldError: {
    borderColor: colors.danger,
  },
  fieldDisabled: {
    backgroundColor: colors.surfaceWarm,
  },
  input: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
    minWidth: 0,
  },
  inputMultiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  helper: {
    marginLeft: 2,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
});
