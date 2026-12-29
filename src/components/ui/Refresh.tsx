import { RefreshControl } from "react-native";

import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

/** Pull-to-refresh untuk menyinkronkan ulang data dari Supabase. */
export function AppRefreshControl() {
  const { refreshing, refresh } = useApp();
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      tintColor={colors.primary}
      colors={[colors.primary]}
    />
  );
}
