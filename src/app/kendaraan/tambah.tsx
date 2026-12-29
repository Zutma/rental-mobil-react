import { OwnerGate } from "@/components/OwnerGate";
import { CarForm } from "@/features/fleet/CarForm";

export default function TambahKendaraanScreen() {
  return (
    <OwnerGate title="Tambah Mobil">
      <CarForm />
    </OwnerGate>
  );
}
