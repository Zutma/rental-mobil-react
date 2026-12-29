import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DateField } from "@/components/ui/DateField";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { normalizePhone } from "@/domain/format";
import type { Customer } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

export function CustomerForm({ customer }: { customer?: Customer }) {
  const { saveCustomer } = useApp();
  const toast = useToast();

  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [nik, setNik] = useState(customer?.nik ?? "");
  const [simNumber, setSimNumber] = useState(customer?.simNumber ?? "");
  const [simExpiry, setSimExpiry] = useState<string | undefined>(customer?.simExpiry);
  const [address, setAddress] = useState(customer?.address ?? "");
  const [notes, setNotes] = useState(customer?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const submit = () => {
    setFormError("");
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama pelanggan minimal 2 karakter.";
    const normalizedPhone = normalizePhone(phone);
    if (normalizedPhone.length < 9) errs.phone = "Nomor WhatsApp minimal 9 digit.";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Format email tidak valid.";
    }
    const nikDigits = nik.replace(/\D/g, "");
    if (nikDigits && nikDigits.length !== 16) errs.nik = "NIK harus 16 digit angka.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.show("Periksa kembali data pelanggan.", "error");
      return;
    }

    const result = saveCustomer(
      {
        name,
        phone: normalizedPhone,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        nik: nikDigits || undefined,
        simNumber: simNumber.trim() || undefined,
        simExpiry,
        notes: notes.trim() || undefined,
      },
      customer?.id,
    );
    if (!result.ok) {
      setFormError(result.error ?? "Gagal menyimpan pelanggan.");
      toast.show(result.error ?? "Gagal menyimpan pelanggan.", "error");
      return;
    }
    if (customer) {
      toast.show("Data pelanggan diperbarui.");
      router.back();
    } else {
      toast.show("Pelanggan baru ditambahkan.");
      router.replace(`/pelanggan/${result.id}`);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={customer ? "Simpan Perubahan" : "Simpan Pelanggan"}
          size="lg"
          icon="checkmark-circle-outline"
          onPress={submit}
        />
      }
    >
      <AppHeader
        title={customer ? "Edit Pelanggan" : "Tambah Pelanggan"}
        subtitle={customer ? customer.name : "Lengkapi data identitas penyewa"}
      />

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="person-outline" size={32} iconSize={17} />
          <AppText variant="h3">Kontak utama</AppText>
        </View>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Rina Wijaya"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setErrors((e) => ({ ...e, name: "" }));
          }}
          error={errors.name}
          autoCapitalize="words"
          required
        />
        <Input
          label="Nomor WhatsApp"
          placeholder="0812 3456 7890"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            setErrors((e) => ({ ...e, phone: "" }));
          }}
          error={errors.phone}
          keyboardType="phone-pad"
          icon="logo-whatsapp"
          hint="Dipakai untuk menghubungi pelanggan lewat WhatsApp."
          required
        />
        <Input
          label="Email (opsional)"
          placeholder="nama@email.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setErrors((e) => ({ ...e, email: "" }));
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          icon="mail-outline"
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="card-outline" size={32} iconSize={17} />
          <AppText variant="h3">Dokumen identitas</AppText>
        </View>
        <Input
          label="NIK (KTP)"
          placeholder="16 digit angka"
          value={nik}
          onChangeText={(text) => {
            setNik(text.replace(/\D/g, "").slice(0, 16));
            setErrors((e) => ({ ...e, nik: "" }));
          }}
          error={errors.nik}
          keyboardType="number-pad"
          maxLength={16}
          hint={nik ? `${nik.replace(/\D/g, "").length}/16 digit` : "Opsional, memudahkan verifikasi saat check-out."}
        />
        <Input
          label="Nomor SIM"
          placeholder="Contoh: 1234-5678-9012"
          value={simNumber}
          onChangeText={setSimNumber}
          autoCapitalize="characters"
        />
        <DateField
          label="Masa berlaku SIM"
          value={simExpiry}
          onChange={setSimExpiry}
          placeholder="Pilih tanggal kedaluwarsa SIM"
          clearable
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="location-outline" size={32} iconSize={17} />
          <AppText variant="h3">Alamat & catatan</AppText>
        </View>
        <Input
          label="Alamat (opsional)"
          placeholder="Contoh: Jl. Bangka Raya No. 10, Mampang Prapatan, Jakarta Selatan"
          value={address}
          onChangeText={setAddress}
          multiline
        />
        <Input
          label="Catatan internal (opsional)"
          placeholder="Contoh: pelanggan langganan, minta mobil matic"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <View style={styles.noteBox}>
          <AppText variant="caption" color={colors.muted}>
            Data pelanggan hanya tersimpan di perangkat ini dan hanya dapat dilihat oleh tim bisnis Anda.
          </AppText>
        </View>
      </Card>

      {formError ? (
        <InfoBanner tone="danger" title="Gagal menyimpan" message={formError} />
      ) : null}

      {customer?.isBlacklisted ? (
        <InfoBanner
          tone="warning"
          icon="ban-outline"
          title="Pelanggan berstatus blacklist"
          message="Pelanggan ini tidak dapat dipilih saat membuat booking baru. Hapus blacklist dari halaman detail bila sudah aman."
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  noteBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 11,
  },
});
