import { router } from "expo-router";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { useApp } from "@/store/AppProvider";

export function OwnerGate({ title, children }: { title: string; children: ReactNode }) {
  const { isOwner } = useApp();
  if (isOwner) return <>{children}</>;
  return (
    <Screen>
      <AppHeader title={title} />
      <EmptyState
        icon="lock-closed-outline"
        title="Khusus Pemilik Bisnis"
        description="Halaman ini hanya dapat diakses oleh pemilik. Silakan kembali ke menu Lainnya."
        actionLabel="Kembali ke Lainnya"
        onAction={() => router.replace("/lainnya")}
      />
    </Screen>
  );
}
