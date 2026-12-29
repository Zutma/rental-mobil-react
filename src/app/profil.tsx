import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { useApp } from "@/store/AppProvider";

export default function ProfilScreen() {
  const { currentUser, business, updateProfile, changePassword } = useApp();
  const toast = useToast();

  const [name, setName] = useState(currentUser?.name ?? "");
  const [email, setEmail] = useState(currentUser?.email ?? "");
  const [phone, setPhone] = useState(currentUser?.phone ?? "");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async () => {
    if (savingProfile) return;
    setProfileError("");
    setSavingProfile(true);
    const result = await updateProfile({ name, email, phone });
    setSavingProfile(false);
    if (!result.ok) {
      setProfileError(result.error ?? "Gagal menyimpan profil.");
      toast.show(result.error ?? "Gagal menyimpan profil.", "error");
      return;
    }
    toast.show("Profil berhasil disimpan.");
  };

  const savePassword = async () => {
    if (savingPassword) return;
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    setSavingPassword(true);
    const result = await changePassword(currentPassword, newPassword);
    setSavingPassword(false);
    if (!result.ok) {
      setPasswordError(result.error ?? "Gagal mengubah kata sandi.");
      toast.show(result.error ?? "Gagal mengubah kata sandi.", "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.show("Kata sandi berhasil diubah.");
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <AppHeader title="Profil Saya" subtitle="Data akun dan keamanan" />

      <Card style={styles.identity}>
        <Avatar name={currentUser?.name ?? "Pengguna"} size={54} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title">{currentUser?.name ?? "-"}</AppText>
          <AppText variant="caption" color={colors.muted}>
            {currentUser?.role === "owner" ? "Pemilik" : "Karyawan"} · {business?.name ?? "-"}
          </AppText>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <AppText variant="h3">Data Akun</AppText>
        <Input
          label="Nama lengkap"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setProfileError("");
          }}
          autoCapitalize="words"
          required
        />
        <Input
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setProfileError("");
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          required
        />
        <Input
          label="Nomor HP / WhatsApp"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            setProfileError("");
          }}
          keyboardType="phone-pad"
          required
        />
        {profileError ? (
          <InfoBanner tone="danger" title="Gagal menyimpan" message={profileError} />
        ) : null}
        <Button
          label="Simpan Profil"
          icon="checkmark-circle-outline"
          loading={savingProfile}
          onPress={() => void saveProfile()}
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <AppText variant="h3">Ubah Kata Sandi</AppText>
        <Input
          label="Kata sandi saat ini"
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            setPasswordError("");
          }}
          secureTextEntry
          autoCapitalize="none"
        />
        <Input
          label="Kata sandi baru"
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            setPasswordError("");
          }}
          hint="Minimal 6 karakter."
          secureTextEntry
          autoCapitalize="none"
        />
        <Input
          label="Ulangi kata sandi baru"
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            setPasswordError("");
          }}
          secureTextEntry
          autoCapitalize="none"
        />
        {passwordError ? (
          <InfoBanner tone="danger" title="Gagal mengubah" message={passwordError} />
        ) : null}
        <Button
          label="Ubah Kata Sandi"
          variant="secondary"
          icon="lock-closed-outline"
          loading={savingPassword}
          onPress={() => void savePassword()}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
