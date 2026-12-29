import { router, useLocalSearchParams } from "expo-router";

import { OwnerGate } from "@/components/OwnerGate";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { CarForm } from "@/features/fleet/CarForm";
import { useApp } from "@/store/AppProvider";

export default function EditKendaraanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { businessCars } = useApp();
  const car = businessCars.find((c) => c.id === id);

  if (!car) {
    return (
      <Screen>
        <AppHeader title="Edit Mobil" />
        <EmptyState
          icon="car-outline"
          title="Mobil tidak ditemukan"
          description="Data mobil mungkin sudah dihapus atau tidak berasal dari bisnis ini."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <OwnerGate title="Edit Mobil">
      <CarForm car={car} />
    </OwnerGate>
  );
}
