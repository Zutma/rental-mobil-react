import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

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

export default function GabungScreen() {
  const { acceptInvite } = useApp();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    if (code.trim().length !== 6) {
      setError("Kode undangan terdiri dari 6 digit angka.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Format email tidak valid.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 9) {
      setError("Nomor WhatsApp minimal 9 digit.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    const result = acceptInvite({ code, name, email, phone, password });
    if (!result.ok) {
      setError(result.error ?? "Gagal bergabung.");
      toast.show(result.error ?? "Gagal bergabung.", "error");
    }
  };

  return (
    <Screen
      footer={
        <Button label="Gabung ke Bisnis" size="lg" icon="people-outline" onPress={submit} />
      }
    >
      <AppHeader title="Gabung Bisnis" subtitle="Masuk sebagai karyawan lewat undangan pemilik" />

      <InfoBanner
        tone="primary"
        icon="ticket-outline"
        title="Punya kode undangan?"
        message="Minta kode 6 digit dari pemilik bisnis Anda. Untuk demo, coba kode 849201 (berlaku 7 hari)."
      />

      <Card style={{ gap: 14 }}>
        <Input
          label="Kode undangan"
          placeholder="6 digit, contoh 849201"
          value={code}
          onChangeText={(text) => {
            setCode(text.replace(/\D/g, "").slice(0, 6));
            setError("");
          }}
          icon="key-outline"
          keyboardType="number-pad"
          maxLength={6}
          error={error || undefined}
          required
        />
        <Input
          label="Nama lengkap"
          placeholder="Nama Anda"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError("");
          }}
          icon="person-outline"
          autoCapitalize="words"
          required
        />
        <Input
          label="Email"
          placeholder="nama@email.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setError("");
          }}
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          required
        />
        <Input
          label="Nomor WhatsApp"
          placeholder="0812xxxxxxxx"
          value={phone}
          onChangeText={(text) => {
            setPhone(text.replace(/[^\d+]/g, ""));
            setError("");
          }}
          icon="logo-whatsapp"
          keyboardType="phone-pad"
          required
        />
        <Input
          label="Kata sandi"
          placeholder="Buat kata sandi minimal 6 karakter"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setError("");
          }}
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
          required
        />
      </Card>

      <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 4 }}>
        Sudah punya akun? Cukup isi email dan kata sandi akun lama Anda bersama kode undangan.
        Karyawan hanya dapat mengakses fitur operasional sesuai izin dari pemilik.
      </AppText>

      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
        <AppText variant="small" color={colors.muted}>
          Sudah tergabung?{" "}
        </AppText>
        <Pressable onPress={() => router.replace("/masuk")} hitSlop={6} accessibilityRole="button">
          <AppText variant="smallStrong" color={colors.primaryDark}>
            Masuk di sini
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}
