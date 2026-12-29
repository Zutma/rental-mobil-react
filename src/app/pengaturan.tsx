import { router } from "expo-router";
import { useState } from "react";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

function PengaturanContent() {
  const { business, updateBusiness, resetDemo } = useApp();
  const toast = useToast();

  const [name, setName] = useState(business?.name ?? "");
  const [city, setCity] = useState(business?.city ?? "");
  const [address, setAddress] = useState(business?.address ?? "");
  const [postalCode, setPostalCode] = useState(business?.postalCode ?? "");
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp ?? "");
  const [email, setEmail] = useState(business?.email ?? "");
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const save = async () => {
    if (saving) return;
    setError("");
    setSaving(true);
    const result = await updateBusiness({
      name,
      city: city.trim(),
      address: address.trim(),
      postalCode: postalCode.trim() || undefined,
      whatsapp,
      email,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Gagal menyimpan pengaturan.");
      toast.show(result.error ?? "Gagal menyimpan pengaturan.", "error");
      return;
    }
    toast.show("Pengaturan bisnis disimpan.");
  };

  const confirmReset = async () => {
    if (resetting) return;
    setResetOpen(false);
    setResetting(true);
    const result = await resetDemo("pro");
    setResetting(false);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengembalikan data demo.", "error");
      return;
    }
    toast.show("Data demo dikembalikan ke kondisi awal.", "info");
    router.replace("/beranda");
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <AppHeader title="Pengaturan Bisnis" subtitle="Identitas bisnis rental Anda" />

      <Card style={{ gap: 14 }}>
        <AppText variant="h3">Informasi Bisnis</AppText>
        <Input
          label="Nama bisnis"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError("");
          }}
          autoCapitalize="words"
          required
        />
        <Input
          label="Kota"
          value={city}
          onChangeText={setCity}
          autoCapitalize="words"
        />
        <Input
          label="Alamat"
          value={address}
          onChangeText={setAddress}
          multiline
        />
        <Input
          label="Kode pos"
          value={postalCode}
          onChangeText={setPostalCode}
          keyboardType="number-pad"
        />
        <Input
          label="Nomor WhatsApp"
          value={whatsapp}
          onChangeText={(text) => {
            setWhatsapp(text);
            setError("");
          }}
          keyboardType="phone-pad"
          icon="logo-whatsapp"
          required
        />
        <Input
          label="Email bisnis"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setError("");
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          required
        />
        {error ? <InfoBanner tone="danger" title="Gagal menyimpan" message={error} /> : null}
        <Button
          label="Simpan Pengaturan"
          icon="checkmark-circle-outline"
          loading={saving}
          onPress={() => void save()}
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Data Demo</AppText>
        <AppText variant="small" color={colors.muted}>
          Kembalikan seluruh data ke contoh awal Rental Budi (paket Pro). Perubahan yang Anda
          buat akan diganti.
        </AppText>
        <Button
          label="Kembalikan Data Demo"
          variant="outline"
          icon="refresh-outline"
          loading={resetting}
          onPress={() => setResetOpen(true)}
        />
      </Card>

      <ConfirmDialog
        visible={resetOpen}
        title="Kembalikan data demo?"
        message="Semua data bisnis, booking, pembayaran, dan akun akan diganti dengan data contoh Rental Budi paket Pro."
        confirmLabel="Ya, Kembalikan"
        tone="danger"
        icon="refresh-outline"
        onConfirm={() => void confirmReset()}
        onCancel={() => setResetOpen(false)}
      />
    </Screen>
  );
}

export default function PengaturanScreen() {
  return (
    <OwnerGate title="Pengaturan Bisnis">
      <PengaturanContent />
    </OwnerGate>
  );
}

