import { router } from "expo-router";
import { useState } from "react";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

function TambahKaryawanForm() {
  const { addEmployee } = useApp();
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    setFormError("");
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama minimal 2 karakter.";
    const emailTrim = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      errs.email = "Format email tidak valid.";
    }
    if (password.length < 6) errs.password = "Kata sandi minimal 6 karakter.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.show("Periksa kembali data karyawan.", "error");
      return;
    }

    setSaving(true);
    const result = await addEmployee({ name, email, password });
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error ?? "Gagal menambah karyawan.");
      toast.show(result.error ?? "Gagal menambah karyawan.", "error");
      return;
    }
    toast.show("Karyawan berhasil ditambahkan.");
    router.back();
  };

  return (
    <Screen
      footer={
        <Button
          label="Simpan Karyawan"
          size="lg"
          icon="checkmark-circle-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader title="Tambah Karyawan" subtitle="Buat akun untuk karyawan" />

      <Card style={{ gap: 14 }}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Dedi Kurniawan"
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
          label="Email"
          placeholder="nama@rentalbudi.id"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setErrors((e) => ({ ...e, email: "" }));
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          required
        />
        <Input
          label="Kata sandi"
          placeholder="Minimal 6 karakter"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setErrors((e) => ({ ...e, password: "" }));
          }}
          error={errors.password}
          hint="Karyawan memakai email dan kata sandi ini untuk masuk ke aplikasi."
          secureTextEntry
          autoCapitalize="none"
          required
        />
      </Card>

      <Card style={{ gap: 6 }}>
        <AppText variant="h3">Akses karyawan</AppText>
        <AppText variant="small" color={colors.muted}>
          Karyawan dapat membuat booking, mencatat pembayaran, serta melakukan check-out dan
          check-in. Pengaturan bisnis, laporan, dan langganan hanya dapat diakses pemilik.
        </AppText>
      </Card>

      {formError ? <InfoBanner tone="danger" title="Gagal menyimpan" message={formError} /> : null}
    </Screen>
  );
}

export default function TambahKaryawanScreen() {
  return (
    <OwnerGate title="Tambah Karyawan">
      <TambahKaryawanForm />
    </OwnerGate>
  );
}

