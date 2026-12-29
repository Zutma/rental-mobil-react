import { useApp } from "@/store/AppProvider";

import { Button } from "./Button";
import { InfoBanner } from "./InfoBanner";

/** Banner kegagalan sinkronisasi saat data workspace sudah tampil (mis. pull-to-refresh gagal). */
export function SyncBanner() {
  const { syncError, refresh, refreshing } = useApp();
  if (!syncError) return null;

  return (
    <InfoBanner
      tone="warning"
      title="Gagal menyinkronkan data"
      message={syncError}
      right={
        <Button
          label="Coba Lagi"
          size="sm"
          variant="outline"
          fullWidth={false}
          loading={refreshing}
          onPress={() => void refresh()}
        />
      }
    />
  );
}
