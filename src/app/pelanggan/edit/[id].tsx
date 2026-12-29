import { router, useLocalSearchParams } from "expo-router";

import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { CustomerForm } from "@/features/customers/CustomerForm";
import { useApp } from "@/store/AppProvider";

export default function EditPelangganScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { businessCustomers } = useApp();
  const customer = businessCustomers.find((c) => c.id === id);

  if (!customer) {
    return (
      <Screen>
        <AppHeader title="Edit Pelanggan" />
        <EmptyState
          icon="person-outline"
          title="Pelanggan tidak ditemukan"
          description="Data pelanggan mungkin sudah dihapus atau bukan milik bisnis ini."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return <CustomerForm customer={customer} />;
}
