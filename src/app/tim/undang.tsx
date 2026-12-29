import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { INVITE_VALID_DAYS } from "@/domain/constants";
import { addDays } from "@/domain/date";
import { formatDateShort } from "@/domain/format";
import { countActiveUsers, countPendingInvites, seatsUsed } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

export default function UndangKaryawanScreen() {
  const { effectivePlan, limits, businessUsers, businessInvites, inviteEmployee } = useApp();
  const toast = useToast();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [created, setCreated] = useState<{ id: string; code: string; name: string; contact: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const used = seatsUsed(businessUsers, businessInvites);
  const seatAvailable = !Number.isFinite(limits.maxUsers) || used < limits.maxUsers;

  const submit = () => {
    setFormError("");
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama karyawan minimal 2 karakter.";
    const c = contact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
    const digits = c.replace(/\D/g, "");
    if (!isEmail && digits.length < 9) {
      errs.contact = "Masukkan nomor WhatsApp (min. 9 digit) atau email yang valid.";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const result = inviteEmployee({ name, contact: isEmail ? c.toLowerCase() : c });
    if (!result.ok || !result.code) {
      setFormError(result.error ?? "Gagal membuat undangan.");
      toast.show(result.error ?? "Gagal membuat undangan.", "error");
      return;
    }
    const invite = businessInvites.find((i) => i.id === result.id);
    setCreated({
      id: result.id ?? "",
      code: result.code,
      name: name.trim(),
      contact: isEmail ? c.toLowerCase() : c,
      expiresAt: invite?.expiresAt ?? addDays(new Date(), INVITE_VALID_DAYS).toISOString(),
    });
    toast.show("Kode undangan berhasil dibuat.");
  };

  const copyCode = async () => {
    if (!created) return;
    await Clipboard.setStringAsync(created.code);
    setCopied(true);
    toast.show("Kode undangan disalin.");
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setCreated(null);
    setName("");
    setContact("");
    setCopied(false);
  };

  if (created) {
    return (
      <OwnerGate title="Undang Karyawan">
        <Screen
          footer={
            <View style={{ gap: 9 }}>
              <Button
                label={copied ? "Kode Tersalin" : "Salin Kode Undangan"}
                icon={copied ? "checkmark-circle-outline" : "copy-outline"}
                size="lg"
                onPress={copyCode}
              />
              <Button
                label="Undang Karyawan Lain"
                variant="outline"
                icon="person-add-outline"
                onPress={reset}
              />
            </View>
          }
        >
          <AppHeader title="Undangan Siap" subtitle="Bagikan kode ke karyawan" />

          <Card style={{ alignItems: "center", gap: 10, paddingVertical: 22 }}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark" size={30} color={colors.success} />
            </View>
            <AppText variant="h2" align="center">
              Undangan untuk {created.name}
            </AppText>
            <AppText variant="small" color={colors.muted} align="center">
              Kirim kode di bawah ke {created.contact}. Karyawan memilih menu Gabung dengan kode lalu
              membuat akun.
            </AppText>
            <View style={styles.codeBox}>
              <AppText variant="tiny" color={colors.muted}>
                KODE UNDANGAN
              </AppText>
              <AppText variant="display" style={{ letterSpacing: 6 }} selectable>
                {created.code}
              </AppText>
            </View>
            <Badge
              label={`Berlaku sampai ${formatDateShort(created.expiresAt)}`}
              tone="warning"
              size="sm"
            />
          </Card>

          <Card style={{ gap: 10 }}>
            <AppText variant="h3">Langkah untuk karyawan</AppText>
            {[
              "Keluar dari akun saat ini, lalu buka halaman awal RentalKu.",
              "Pilih \"Gabung dengan Kode\" di halaman Masuk.",
              "Masukkan kode undangan, lalu lengkapi nama, email, nomor WA, dan kata sandi.",
              "Setelah bergabung, karyawan langsung masuk ke bisnis Anda dengan peran Karyawan.",
            ].map((step, index) => (
              <View key={step} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                    {index + 1}
                  </AppText>
                </View>
                <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                  {step}
                </AppText>
              </View>
            ))}
          </Card>

          <InfoBanner
            tone="neutral"
            icon="time-outline"
            message="Kode hanya berlaku 7 hari dan sekali pakai. Anda dapat membatalkan undangan kapan saja dari halaman Tim & Karyawan."
          />

          <Button label="Lihat Tim" variant="ghost" onPress={() => router.replace("/tim")} />
        </Screen>
      </OwnerGate>
    );
  }

  return (
    <OwnerGate title="Undang Karyawan">
      <Screen
        footer={
          <Button
            label="Buat Kode Undangan"
            icon="mail-outline"
            size="lg"
            disabled={!seatAvailable}
            onPress={submit}
          />
        }
      >
        <AppHeader title="Undang Karyawan" subtitle="Buat kode undangan untuk bergabung" />

        {!seatAvailable ? (
          <InfoBanner
            tone="warning"
            icon="lock-closed-outline"
            title="Kuota pengguna sudah penuh"
            message={
              effectivePlan === "free"
                ? "Paket Free hanya untuk 1 pemilik. Upgrade ke Pro untuk mengundang karyawan."
                : `Paket Pro mendukung maksimal ${limits.maxUsers} pengguna aktif dan undangan tertunda. Batalkan undangan atau nonaktifkan karyawan terlebih dahulu.`
            }
            right={
              effectivePlan === "free" ? (
                <Button
                  label="Upgrade"
                  size="sm"
                  fullWidth={false}
                  onPress={() => router.push("/langganan")}
                />
              ) : undefined
            }
          />
        ) : (
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <IconBox name="people-outline" size={36} iconSize={18} />
              <View style={{ flex: 1 }}>
                <AppText variant="smallStrong">
                  Kursi terpakai: {countActiveUsers(businessUsers)} aktif + {countPendingInvites(businessInvites)} undangan = {used}
                  {Number.isFinite(limits.maxUsers) ? `/${limits.maxUsers}` : ""}
                </AppText>
                <AppText variant="caption" color={colors.muted}>
                  Paket {effectivePlan === "trial" ? "Pro Trial" : effectivePlan === "pro" ? "Pro" : "Free"} · setiap
                  undangan memakai satu kursi sampai dibatalkan atau diterima.
                </AppText>
              </View>
            </View>
          </Card>
        )}

        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
            <IconBox name="person-add-outline" size={32} iconSize={17} />
            <AppText variant="h3">Data karyawan</AppText>
          </View>
          <Input
            label="Nama karyawan"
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
            label="Nomor WhatsApp atau email"
            placeholder="0812 3456 7890 atau nama@email.com"
            value={contact}
            onChangeText={(text) => {
              setContact(text);
              setErrors((e) => ({ ...e, contact: "" }));
            }}
            error={errors.contact}
            autoCapitalize="none"
            keyboardType="email-address"
            hint="Kode undangan akan Anda bagikan sendiri ke kontak ini."
            required
          />
        </Card>

        {formError ? <InfoBanner tone="danger" title="Gagal membuat undangan" message={formError} /> : null}

        <InfoBanner
          tone="info"
          icon="information-circle-outline"
          title="Cara kerja undangan"
          message="Aplikasi membuat kode 6 digit yang berlaku 7 hari. Karyawan memakai kode tersebut di halaman Gabung untuk membuat akun dan langsung tergabung di bisnis Anda."
        />
      </Screen>
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successBg,
    alignItems: "center",
    justifyContent: "center",
  },
  codeBox: {
    width: "100%",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 16,
    marginVertical: 4,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
});
