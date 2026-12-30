import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: ReactNode;
  withTabBar?: boolean;
  refreshControl?: React.ReactElement<React.ComponentProps<typeof RefreshControl>>;
}

export function Screen({
  children,
  scroll = true,
  contentStyle,
  footer,
  withTabBar = false,
  refreshControl,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomSpace = (footer ? 24 : withTabBar ? 24 : 24 + insets.bottom);

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.content,
              { paddingTop: insets.top + 12, paddingBottom: bottomSpace },
              contentStyle,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            // react-native-web's RefreshControl membuang children ScrollView,
            // jadi pull-to-refresh hanya dipasang di native.
            refreshControl={Platform.OS === "web" ? undefined : refreshControl}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.flex,
              { paddingTop: insets.top },
              footer ? null : { paddingBottom: insets.bottom },
            ]}
          >
            {children}
          </View>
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
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Non-scrolling screen whose children manage their own scrolling. */
export function ScreenFill({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }, style]}>{children}</View>
  );
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    gap: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
