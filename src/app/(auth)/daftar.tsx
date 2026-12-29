import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { AppHeader } from "@/components/ui/Header";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

export default function DaftarScreen() {
  const { register } = useApp();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [termsOpen, setTermsOpen] = useState(false);

  const submit = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Nama minimal 2 karakter.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Format email tidak valid.";
    if (phone.replace(/\D/g, "").length < 9) next.phone = "Nomor WhatsApp minimal 9 digit.";
    if (password.length < 6) next.password = "Kata sandi minimal 6 karakter.";
    if (confirm !== password) next.confirm = "Konfirmasi kata sandi tidak sama.";
    if (!agree) next.agree = "Anda harus menyetujui Syarat & Ketentuan.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = register({ name, email, phone, password });
    if (!result.ok) {
      setErrors({ general: result.error ?? "Pendaftaran gagal." });
      toast.show(result.error ?? "Pendaftaran gagal.", "error");
    }
  };

  return (
    <Screen
      footer={
        <Button label="Daftar & Buat Bisnis" size="lg" iconRight="arrow-forward" onPress={submit} />
      }
    >
      <AppHeader title="Daftar Akun" subtitle="Langkah 1 dari 2 · Buat akun pemilik" />

      <Card style={{ gap: 14 }}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Budi Santoso"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setErrors((e) => ({ ...e, name: "" }));
          }}
          icon="person-outline"
          autoCapitalize="words"
          error={errors.name}
          required
        />
        <Input
          label="Email"
          placeholder="nama@email.com"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setErrors((e) => ({ ...e, email: "", general: "" }));
          }}
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.email}
          required
        />
        <Input
          label="Nomor WhatsApp"
          placeholder="0812xxxxxxxx"
          value={phone}
          onChangeText={(text) => {
            setPhone(text.replace(/[^\d+]/g, ""));
            setErrors((e) => ({ ...e, phone: "" }));
          }}
          icon="logo-whatsapp"
          keyboardType="phone-pad"
          error={errors.phone}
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
          icon="lock-closed-outline"
          secureTextEntry
          autoCapitalize="none"
          error={errors.password}
          hint="Gunakan minimal 6 karakter yang mudah Anda ingat."
          required
        />
        <Input
          label="Konfirmasi kata sandi"
          placeholder="Ulangi kata sandi"
          value={confirm}
          onChangeText={(text) => {
            setConfirm(text);
            setErrors((e) => ({ ...e, confirm: "" }));
          }}
          icon="shield-checkmark-outline"
          secureTextEntry
          autoCapitalize="none"
          error={errors.confirm}
          required
        />
      </Card>

      <Card>
        <Checkbox
          checked={agree}
          onChange={(value) => {
            setAgree(value);
            setErrors((e) => ({ ...e, agree: "" }));
          }}
          label={
            <AppText variant="small" color={colors.muted}>
              Saya menyetujui{" "}
              <AppText
                variant="smallStrong"
                color={colors.primaryDark}
                onPress={() => setTermsOpen(true)}
              >
                Syarat & Ketentuan
              </AppText>{" "}
              serta Kebijakan Privasi RentalKu.
            </AppText>
          }
        />
        {errors.agree ? (
          <AppText variant="caption" color={colors.danger} style={{ marginTop: 6, marginLeft: 32 }}>
            {errors.agree}
          </AppText>
        ) : null}
      </Card>

      {errors.general ? (
        <AppText variant="small" color={colors.danger} align="center">
          {errors.general}
        </AppText>
      ) : null}

      <View style={styles.footerLink}>
        <AppText variant="small" color={colors.muted}>
          Sudah punya akun?{" "}
        </AppText>
        <Pressable onPress={() => router.replace("/masuk")} hitSlop={6} accessibilityRole="button">
          <AppText variant="smallStrong" color={colors.primaryDark}>
            Masuk
          </AppText>
        </Pressable>
      </View>

      <BottomSheet
        visible={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Syarat & Ketentuan (Ringkasan Demo)"
        subtitle="Versi simulasi untuk tugas pembelajaran"
        footer={<Button label="Saya Mengerti" onPress={() => setTermsOpen(false)} />}
      >
        <AppText variant="small" color={colors.muted}>
          RentalKu versi ini adalah aplikasi simulasi lokal untuk mengelola bisnis rental mobil.
          Data disimpan di perangkat Anda dan tidak dikirim ke server mana pun.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          1. Satu bisnis memiliki data terpisah dari bisnis lain (multi-tenant lokal).
        </AppText>
        <AppText variant="small" color={colors.muted}>
          2. Pemilik bertanggung jawab atas kebenaran data kendaraan, pelanggan, harga sewa,
          deposit, dan pembayaran yang dicatat.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          3. Pembayaran langganan Pro sebesar Rp99.000/bulan pada versi ini hanya simulasi dan tidak
          menagih uang sungguhan.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          4. Lokasi kendaraan pada peta merupakan data simulasi. Untuk pelacakan nyata diperlukan
          perangkat GPS dan server pencatat posisi.
        </AppText>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerLink: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    
  },
});
