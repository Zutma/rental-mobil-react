import { Ionicons } from "@expo/vector-icons";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, font, radius, shadowStrong } from "@/constants/theme";

import { AppText } from "./AppText";

type ToastTone = "success" | "error" | "info";

interface ToastState {
  message: string;
  tone: ToastTone;
  key: number;
}

const ToastContext = createContext<{ show: (message: string, tone?: ToastTone) => void } | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const show = useCallback((message: string, tone: ToastTone = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, tone, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View
          pointerEvents="none"
          style={[styles.toastWrap, { top: insets.top + 10 }]}
        >
          <View
            style={[
              styles.toast,
              {
                backgroundColor:
                  toast.tone === "error"
                    ? colors.danger
                    : toast.tone === "info"
                      ? colors.text
                      : "#166534",
              },
            ]}
          >
            <Ionicons
              name={
                toast.tone === "error"
                  ? "alert-circle"
                  : toast.tone === "info"
                    ? "information-circle"
                    : "checkmark-circle"
              }
              size={18}
              color="#FFFFFF"
            />
            <AppText
              variant="smallStrong"
              color="#FFFFFF"
              style={{ flexShrink: 1 }}
            >
              {toast.message}
            </AppText>
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam ToastProvider");
  return ctx;
}

const styles = StyleSheet.create({
  toastWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    zIndex: 9999,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.full,
    maxWidth: 420,
    ...shadowStrong,
  },
});
