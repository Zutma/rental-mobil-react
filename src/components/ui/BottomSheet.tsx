import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadowStrong } from "@/constants/theme";

import { AppText } from "./AppText";
import { IconButton } from "./Button";

export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  scroll = true,
  maxHeight = "92%",
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  maxHeight?: `${number}%`;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Tutup panel"
          accessibilityRole="button"
        />
        <View style={[styles.sheet, { maxHeight }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>
          {title ? (
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="h3">{title}</AppText>
                {subtitle ? (
                  <AppText variant="caption" color={colors.muted}>
                    {subtitle}
                  </AppText>
                ) : null}
              </View>
              <IconButton
                icon="close"
                onPress={onClose}
                size={36}
                tone="ghost"
                accessibilityLabel="Tutup"
              />
            </View>
          ) : null}
          {scroll ? (
            <ScrollView
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.content, { flexShrink: 1 }]}>{children}</View>
          )}
          {footer ? (
            <View
              style={[
                styles.footer,
                { paddingBottom: Math.max(insets.bottom, 14) },
              ]}
            >
              {footer}
            </View>
          ) : (
            <View style={{ height: Math.max(insets.bottom, 14) }} />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  tone = "primary",
  icon,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.dialogRoot}>
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <View style={styles.dialog}>
          <View
            style={[
              styles.dialogIcon,
              { backgroundColor: tone === "danger" ? colors.dangerBg : colors.tint },
            ]}
          >
            <Ionicons
              name={icon ?? (tone === "danger" ? "alert-circle-outline" : "help-circle-outline")}
              size={26}
              color={tone === "danger" ? colors.danger : colors.primaryDark}
            />
          </View>
          <AppText variant="h3" align="center" style={{ marginTop: 12 }}>
            {title}
          </AppText>
          <AppText
            variant="small"
            color={colors.muted}
            align="center"
            style={{ marginTop: 6 }}
          >
            {message}
          </AppText>
          <View style={styles.dialogActions}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={({ pressed }) => [styles.dialogBtn, styles.cancelBtn, pressed ? { opacity: 0.75 } : null]}
            >
              <AppText variant="bodyStrong">{cancelLabel}</AppText>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.dialogBtn,
                { backgroundColor: tone === "danger" ? colors.danger : colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <AppText variant="bodyStrong" color={tone === "danger" ? "#FFFFFF" : colors.text}>
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    overflow: "hidden",
    ...shadowStrong,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 2,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.borderStrong,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 8,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: 8,
  },
  dialogRoot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 22,
    alignItems: "center",
    ...shadowStrong,
  },
  dialogIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  dialogActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
    width: "100%",
  },
  dialogBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: {
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
