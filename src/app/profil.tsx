import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox, SectionTitle } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { formatDateShort } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProfilScreen() {
  const { currentUser, business, isOwner, updateProfile, changePassword } = useApp();
  const toast = useToast();

  const [name, setName] = useState(currentUser?.name ?? "");
  const [email, setEmail] = useState(currentUser?.email ?? "");
  const [phone, setPhone] = useState(currentUser?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");

  if (!currentUser) {
    return (
      <Screen>
        <AppHeader title="Profil Saya" />
        <InfoBanner tone="warning" title="Belum masuk" message="Silakan masuk kembali untuk melihat profil." />
      </Screen>
    );
  }

  const user = currentUser;

  const saveProfile = () => {
    setFormError("");
    setSaved(false);
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama minimal 2 karakter.";
    if (!EMAIL_RE.test(email.trim())) errs.email = "Format email tidak valid.";
    if (phone.replace(/\D/g, "").length < 9) errs.phone = "Nomor WhatsApp minimal 9 digit.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError("Periksa kembali data yang ditandai merah.");
      return;
    }
    const result = updateProfile({ name, email, phone });
    if (!result.ok) {
      setFormError(result.error ?? "Gagal menyimpan profil.");
      toast.show(result.error ?? "Gagal menyimpan profil.", "error");
      return;
    }
    setName(name.trim());
    setEmail(email.trim().toLowerCase());
    setPhone(phone.replace(/\D/g, ""));
    setSaved(true);
    toast.show("Profil berhasil diperbarui.");
    setTimeout(() => setSaved(false), 2000);
  };

  const openPwSheet = () => {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setPwError("");
    setPwOpen(true);
  };

  const submitPassword = () => {
    setPwError("");
    if (!currentPw) {
      setPwError("Masukkan kata sandi saat ini.");
      return;
    }
    if (newPw.length < 6) {
      setPwError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    const result = changePassword(currentPw, newPw);
    if (!result.ok) {
      setPwError(result.error ?? "Gagal mengubah kata sandi.");
      return;
    }
    setPwOpen(false);
    toast.show("Kata sandi berhasil diubah.");
  };

  const accessList = isOwner
    ? [
        "Mengelola armada, booking, pelanggan, dan pembayaran",
        "Melihat omzet, laporan, dan ekspor",
        "Mengundang serta menonaktifkan karyawan",
        "Mengatur langganan dan pengaturan bisnis",
      ]
    : [
        "Membuat dan mengelola booking serta pelanggan",
        "Mencatat pembayaran, check-out, dan check-in",
        "Melihat armada dan peta (tanpa mengubah data mobil)",
        "Tidak dapat melihat omzet, laporan, tim, langganan, dan pengaturan bisnis",
      ];

  return (
    <Screen
      footer={
        <Button
          label={saved ? "Profil Tersimpan" : "Simpan Profil"}
          icon={saved ? "checkmark-circle-outline" : "save-outline"}
          size="lg"
          onPress={saveProfile}
        />
      }
    >
      <AppHeader title="Profil Saya" subtitle={business?.name ?? "Akun RentalKu"} />

      <Card style={{ alignItems: "center", gap: 8, paddingVertical: 20 }}>
        <Avatar name={user.name} size={76} tone={isOwner ? "tint" : "neutral"} />
        <AppText variant="h2" align="center">
          {user.name}
        </AppText>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Badge
            label={isOwner ? "Pemilik" : "Karyawan"}
            tone={isOwner ? "primary" : "info"}
          />
          <Badge
            label={user.status === "aktif" ? "Aktif" : "Nonaktif"}
            tone={user.status === "aktif" ? "success" : "neutral"}
          />
        </View>
        <AppText variant="caption" color={colors.muted}>
          {business?.name ?? "RentalKu"}
        </AppText>
      </Card>

      <SectionTitle title="Data akun" />
      <Card style={{ gap: 14 }}>
        <Input
          label="Nama lengkap"
          placeholder="Nama Anda"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setErrors((e) => ({ ...e, name: "" }));
          }}
          error={errors.name}
          autoCapitalize="words"
          icon="person-outline"
          required
        />
        <Input
          label="Email"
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
          hint="Email dipakai untuk masuk ke RentalKu."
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
          required
        />
        {formError ? <InfoBanner tone="danger" message={formError} /> : null}
      </Card>

      <SectionTitle title="Keamanan" />
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <IconBox name="key-outline" size={40} iconSize={19} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="title">Kata sandi</AppText>
            <AppText variant="caption" color={colors.muted}>
              Gunakan kata sandi yang kuat dan tidak dipakai di aplikasi lain.
            </AppText>
          </View>
        </View>
        <Button
          label="Ganti Password"
          icon="lock-closed-outline"
          variant="outline"
          size="sm"
          onPress={openPwSheet}
        />
      </Card>

      <SectionTitle title="Informasi akun" />
      <Card padded={false} style={{ paddingHorizontal: 14 }}>
        <InfoRow label="Peran" value={isOwner ? "Pemilik bisnis" : "Karyawan"} />
        <InfoRow label="Bisnis" value={business?.name ?? "-"} />
        <InfoRow label="Status akun" value={user.status === "aktif" ? "Aktif" : "Nonaktif"} />
        <InfoRow label="Bergabung" value={formatDateShort(user.createdAt)} last />
      </Card>

      <View>
        <SectionTitle title={isOwner ? "Hak akses pemilik" : "Hak akses karyawan"} />
        <Card style={{ gap: 10 }}>
          {accessList.map((item) => (
            <View key={item} style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <IconBox
                name={isOwner ? "checkmark-circle-outline" : "information-circle-outline"}
                size={24}
                iconSize={15}
                tone={isOwner ? "success" : "info"}
              />
              <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                {item}
              </AppText>
            </View>
          ))}
        </Card>
      </View>

      <InfoBanner
        tone="neutral"
        icon="phone-portrait-outline"
        message="Akun dan kata sandi disimpan lokal di perangkat ini untuk keperluan demo. Jangan gunakan kata sandi akun asli Anda."
      />

      <BottomSheet
        visible={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Ganti Password"
        subtitle="Masukkan kata sandi saat ini dan kata sandi baru"
        footer={
          <Button
            label="Simpan Kata Sandi Baru"
            icon="key-outline"
            onPress={submitPassword}
          />
        }
      >
        <Input
          label="Kata sandi saat ini"
          placeholder="Masukkan kata sandi saat ini"
          value={currentPw}
          onChangeText={(text) => {
            setCurrentPw(text);
            setPwError("");
          }}
          secureTextEntry
          autoCapitalize="none"
          required
        />
        <Input
          label="Kata sandi baru"
          placeholder="Minimal 6 karakter"
          value={newPw}
          onChangeText={(text) => {
            setNewPw(text);
            setPwError("");
          }}
          secureTextEntry
          autoCapitalize="none"
          hint="Gunakan kombinasi huruf dan angka yang mudah Anda ingat."
          required
        />
        <Input
          label="Konfirmasi kata sandi baru"
          placeholder="Ulangi kata sandi baru"
          value={confirmPw}
          onChangeText={(text) => {
            setConfirmPw(text);
            setPwError("");
          }}
          secureTextEntry
          autoCapitalize="none"
          required
        />
        {pwError ? <InfoBanner tone="danger" message={pwError} /> : null}
      </BottomSheet>
    </Screen>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last ? null : styles.infoRowBorder]}>
      <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant="smallStrong" style={{ flex: 1.4, textAlign: "right" }} numberOfLines={2}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
