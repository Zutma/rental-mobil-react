import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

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

export default function LupaPasswordScreen() {
  const { resetPassword } = useApp();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    if (!email.trim()) {
      setError("Masukkan email akun Anda.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    const result = resetPassword(email, password);
    if (!result.ok) {
      setError(result.error ?? "Gagal mengatur ulang kata sandi.");
      return;
    }
    toast.show("Kata sandi berhasil diperbarui. Silakan masuk.");
    router.replace("/masuk");
  };

  return (
    <Screen footer={<Button label="Simpan Kata Sandi Baru" size="lg" onPress={submit} />}>
      <AppHeader title="Lupa Kata Sandi" subtitle="Atur ulang kata sandi akun RentalKu Anda" />

      <InfoBanner
        tone="info"
        message="Versi lokal ini tidak mengirim email. Masukkan email terdaftar lalu tentukan kata sandi baru secara langsung di perangkat ini."
      />

      <Card style={{ gap: 14 }}>
        <Input
          label="Email terdaftar"
          placeholder="nama@email.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setError("");
          }}
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={error || undefined}
          required
        />
        <Input
          label="Kata sandi baru"
          placeholder="Minimal 6 karakter"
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
        <Input
          label="Ulangi kata sandi baru"
          placeholder="Ketik ulang kata sandi baru"
          value={confirm}
          onChangeText={(text) => {
            setConfirm(text);
            setError("");
          }}
          icon="shield-checkmark-outline"
          secureTextEntry
          autoCapitalize="none"
          required
        />
      </Card>

      <View style={{ gap: 4, paddingHorizontal: 4 }}>
        <AppText variant="smallStrong">Butuh bantuan?</AppText>
        <AppText variant="small" color={colors.muted}>
          Jika email Anda tidak dikenali, hubungi pemilik bisnis Anda atau gunakan akun demo di
          halaman Masuk.
        </AppText>
      </View>
    </Screen>
  );
}
