import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BusinessLogo } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

import { useSetupDraft } from "./_layout";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SetupBusinessScreen() {
  const { currentUser } = useApp();
  const { business, setBusiness } = useSetupDraft();
  const [draft, setDraft] = useState(business);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (patch: Partial<typeof draft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const next = () => {
    const errs: Record<string, string> = {};
    if (draft.name.trim().length < 2) errs.name = "Nama rental minimal 2 karakter.";
    if (draft.address.trim().length < 5) errs.address = "Alamat lengkap wajib diisi.";
    if (draft.city.trim().length < 2) errs.city = "Kota wajib diisi.";
    if (draft.postalCode && !/^\d{5}$/.test(draft.postalCode.trim())) {
      errs.postalCode = "Kode pos terdiri dari 5 digit angka.";
    }
    if (draft.whatsapp.replace(/\D/g, "").length < 9) {
      errs.whatsapp = "Nomor WhatsApp minimal 9 digit.";
    }
    if (!EMAIL_RE.test(draft.email.trim())) errs.email = "Format email bisnis tidak valid.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusiness(draft);
    router.push("/setup/paket");
  };

  return (
    <Screen
      footer={<Button label="Lanjut Pilih Paket" size="lg" iconRight="arrow-forward" onPress={next} />}
    >
      <AppHeader
        title="Setup Bisnis"
        subtitle="Langkah 1 dari 2 · Data bisnis rental Anda"
        onBack={() => {
          // Kembali ke halaman sebelumnya atau keluar dari sesi setup.
          if (router.canGoBack()) router.back();
          else router.replace("/masuk");
        }}
      />

      <Card style={{ gap: 14, alignItems: "center" }}>
        <BusinessLogo uri={draft.logoUri} size={76} />
        <View style={{ alignItems: "center", gap: 2 }}>
          <AppText variant="title">Logo bisnis (opsional)</AppText>
          <AppText variant="caption" color={colors.muted} align="center">
            Tampil di invoice dan halaman Lainnya. Jika kosong, logo bawaan RentalKu yang dipakai.
          </AppText>
        </View>
        <View style={{ width: "100%" }}>
          <PhotoPicker
            photos={draft.logoUri ? [draft.logoUri] : []}
            onChange={(photos) => update({ logoUri: photos[0] })}
            max={1}
            hint="Gunakan foto persegi agar logo tidak terpotong."
          />
        </View>
      </Card>

      <InfoBanner
        tone="neutral"
        icon="person-circle-outline"
        title={`Akun pemilik: ${currentUser?.name ?? "-"}`}
        message="Anda akan menjadi pemilik bisnis ini dan dapat mengundang karyawan setelah paket Pro aktif."
      />

      <Card style={{ gap: 14 }}>
        <Input
          label="Nama rental"
          placeholder="Contoh: Rental Budi"
          value={draft.name}
          onChangeText={(text) => {
            update({ name: text });
            setErrors((e) => ({ ...e, name: "" }));
          }}
          icon="car-sport-outline"
          error={errors.name}
          required
        />
        <Input
          label="Alamat lengkap"
          placeholder="Nama jalan, nomor, RT/RW, kelurahan, kecamatan"
          value={draft.address}
          onChangeText={(text) => {
            update({ address: text });
            setErrors((e) => ({ ...e, address: "" }));
          }}
          icon="location-outline"
          multiline
          error={errors.address}
          required
        />
        <View style={styles.twoCol}>
          <Input
            containerStyle={{ flex: 1 }}
            label="Kota / kabupaten"
            placeholder="Jakarta Selatan"
            value={draft.city}
            onChangeText={(text) => {
              update({ city: text });
              setErrors((e) => ({ ...e, city: "" }));
            }}
            error={errors.city}
            required
          />
          <Input
            containerStyle={{ width: 108 }}
            label="Kode pos"
            placeholder="12730"
            value={draft.postalCode}
            onChangeText={(text) => {
              update({ postalCode: text.replace(/\D/g, "").slice(0, 5) });
              setErrors((e) => ({ ...e, postalCode: "" }));
            }}
            keyboardType="number-pad"
            maxLength={5}
            error={errors.postalCode}
          />
        </View>
        <Input
          label="Nomor WhatsApp bisnis"
          placeholder="0812xxxxxxxx"
          value={draft.whatsapp}
          onChangeText={(text) => {
            update({ whatsapp: text.replace(/[^\d+]/g, "") });
            setErrors((e) => ({ ...e, whatsapp: "" }));
          }}
          icon="logo-whatsapp"
          keyboardType="phone-pad"
          error={errors.whatsapp}
          required
        />
        <Input
          label="Email bisnis"
          placeholder="halo@rentalanda.id"
          value={draft.email}
          onChangeText={(text) => {
            update({ email: text });
            setErrors((e) => ({ ...e, email: "" }));
          }}
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.email}
          required
        />
      </Card>

      <AppText variant="caption" color={colors.muted}>
        Data bisnis disimpan lokal di perangkat ini dan dapat diubah kapan saja lewat menu
        Pengaturan.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  twoCol: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
});
