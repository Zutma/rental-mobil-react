import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { normalizePhone } from "@/domain/format";
import type { Customer } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

export function CustomerForm({ customer }: { customer?: Customer }) {
  const { saveCustomer, toggleBlacklist, isOwner } = useApp();
  const toast = useToast();

  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  const submit = async () => {
    if (saving) return;
    setFormError("");
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = "Nama minimal 2 karakter.";
    if (normalizePhone(phone).length < 9) errs.phone = "Nomor HP minimal 9 digit.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.show("Periksa kembali data pelanggan.", "error");
      return;
    }
    setSaving(true);
    const result = await saveCustomer(
      { name, phone, address: address.trim() ? address : undefined },
      customer?.id,
    );
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error ?? "Gagal menyimpan pelanggan.");
      toast.show(result.error ?? "Gagal menyimpan pelanggan.", "error");
      return;
    }
    toast.show(customer ? "Perubahan pelanggan disimpan." : "Pelanggan ditambahkan.");
    if (customer) router.back();
    else router.replace(`/pelanggan/${result.id}`);
  };

  return (
    <Screen
      footer={
        <Button
          label={customer ? "Simpan Perubahan" : "Simpan Pelanggan"}
          size="lg"
          icon="checkmark-circle-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader
        title={customer ? "Edit Pelanggan" : "Tambah Pelanggan"}
        subtitle={customer ? customer.name : "Catat identitas pelanggan"}
      />

      <Card style={{ gap: 14 }}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Reza Mahendra"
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
          label="Nomor HP / WhatsApp"
          placeholder="0812xxxxxxx"
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            setErrors((e) => ({ ...e, phone: "" }));
          }}
          error={errors.phone}
          keyboardType="phone-pad"
          icon="call-outline"
          required
        />
        <Input
          label="Alamat (opsional)"
          placeholder="Contoh: Jl. Kemang Raya No. 5"
          value={address}
          onChangeText={setAddress}
          multiline
        />
      </Card>

      {customer ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Status pelanggan</AppText>
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
              {customer.isBlacklisted
                ? "Pelanggan ini masuk daftar blacklist dan tidak bisa membuat booking baru."
                : "Pelanggan dapat membuat booking baru."}
            </AppText>
          </View>
          {isOwner ? (
            <Button
              label={customer.isBlacklisted ? "Hapus dari Blacklist" : "Masukkan ke Blacklist"}
              variant={customer.isBlacklisted ? "secondary" : "outline"}
              icon="ban-outline"
              loading={toggling}
              onPress={async () => {
                if (toggling) return;
                setToggling(true);
                const result = await toggleBlacklist(customer.id);
                setToggling(false);
                if (!result.ok) {
                  toast.show(result.error ?? "Gagal mengubah status.", "error");
                  return;
                }
                toast.show(
                  customer.isBlacklisted ? "Pelanggan dihapus dari blacklist." : "Pelanggan masuk blacklist.",
                );
              }}
            />
          ) : null}
        </Card>
      ) : null}

      {formError ? <InfoBanner tone="danger" title="Gagal menyimpan" message={formError} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
