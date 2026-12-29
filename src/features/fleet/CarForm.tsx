import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { OptionSelect } from "@/components/ui/Chips";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { NumericField } from "@/components/ui/NumberField";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatRupiah } from "@/domain/format";
import { countActiveCars, getPlanLimits } from "@/domain/plan";
import type { Car, CarStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

const CAR_STATUS_OPTIONS: { value: "tersedia" | "servis"; label: string }[] = [
  { value: "tersedia", label: "Tersedia" },
  { value: "servis", label: "Servis" },
];

export function CarForm({ car }: { car?: Car }) {
  const { business, businessCars, saveCar } = useApp();
  const toast = useToast();

  const [photo, setPhoto] = useState<string[]>(
    car?.photoUri && !car.photoUri.startsWith("sample://") ? [car.photoUri] : [],
  );
  const [brand, setBrand] = useState(car?.brand ?? "");
  const [model, setModel] = useState(car?.model ?? "");
  const [plate, setPlate] = useState(car?.plate ?? "");
  const [pricePerDay, setPricePerDay] = useState(car?.pricePerDay ?? 0);
  const [status, setStatus] = useState<"tersedia" | "servis">(
    car?.status === "servis" ? "servis" : "tersedia",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const limits = getPlanLimits(business?.plan ?? "free");
  const limitReached = !car && countActiveCars(businessCars) >= limits.maxCars;
  const statusLocked = !car ? false : car.status === "disewa" || car.status === "arsip";

  const submit = async () => {
    if (saving) return;
    setFormError("");
    const errs: Record<string, string> = {};
    if (brand.trim().length < 2) errs.brand = "Merek wajib diisi.";
    if (model.trim().length < 1) errs.model = "Model wajib diisi.";
    if (plate.trim().length < 4) errs.plate = "Nomor pelat tidak valid.";
    if (pricePerDay <= 0) errs.pricePerDay = "Tarif sewa per hari wajib diisi.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.show("Periksa kembali data mobil.", "error");
      return;
    }

    setSaving(true);
    const result = await saveCar(
      {
        brand,
        model,
        plate,
        pricePerDay,
        status: car?.status === "disewa" ? undefined : (status as CarStatus),
        photoUri: photo[0],
        photoKey: car?.photoKey,
      },
      car?.id,
    );
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error ?? "Gagal menyimpan mobil.");
      if (result.error?.includes("Paket Free")) setPaywallOpen(true);
      toast.show(result.error ?? "Gagal menyimpan mobil.", "error");
      return;
    }
    if (car) {
      toast.show("Perubahan data mobil disimpan.");
      router.back();
    } else {
      toast.show("Mobil berhasil ditambahkan.");
      router.replace(`/kendaraan/${result.id}`);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={car ? "Simpan Perubahan" : "Simpan Mobil"}
          size="lg"
          icon="checkmark-circle-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader
        title={car ? "Edit Mobil" : "Tambah Mobil"}
        subtitle={
          car ? `${car.brand} ${car.model} · ${car.plate}` : "Lengkapi data mobil untuk armada"
        }
      />

      {limitReached ? (
        <InfoBanner
          tone="warning"
          icon="lock-closed-outline"
          title="Kuota mobil aktif paket Free penuh"
          message="Paket Free hanya mendukung 5 mobil aktif. Upgrade ke Pro untuk menambah mobil tanpa batas."
          right={
            <Pressable
              onPress={() => router.push("/langganan")}
              accessibilityRole="button"
              style={styles.bannerLink}
            >
              <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                Upgrade
              </AppText>
            </Pressable>
          }
        />
      ) : null}

      <Card style={{ gap: 12 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="image-outline" size={32} iconSize={17} />
          <AppText variant="h3">Foto kendaraan (opsional)</AppText>
        </View>
        <PhotoPicker
          photos={photo}
          onChange={(photos) => setPhoto(photos.slice(-1))}
          max={1}
          hint="Opsional. Satu foto cukup untuk mengenali mobil."
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="car-sport-outline" size={32} iconSize={17} />
          <AppText variant="h3">Identitas mobil</AppText>
        </View>
        <Input
          label="Merek"
          placeholder="Contoh: Mitsubishi"
          value={brand}
          onChangeText={(text) => {
            setBrand(text);
            setErrors((e) => ({ ...e, brand: "" }));
          }}
          error={errors.brand}
          autoCapitalize="words"
          required
        />
        <Input
          label="Model"
          placeholder="Contoh: Xpander"
          value={model}
          onChangeText={(text) => {
            setModel(text);
            setErrors((e) => ({ ...e, model: "" }));
          }}
          error={errors.model}
          autoCapitalize="words"
          required
        />
        <Input
          label="Nomor pelat"
          placeholder="B 1234 ABC"
          value={plate}
          onChangeText={(text) => {
            setPlate(text.toUpperCase());
            setErrors((e) => ({ ...e, plate: "" }));
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          error={errors.plate}
          hint="Contoh: B 1455 TYZ."
          required
        />
        <NumericField
          label="Tarif sewa per hari"
          value={pricePerDay}
          onChange={(value) => {
            setPricePerDay(value);
            setErrors((e) => ({ ...e, pricePerDay: "" }));
          }}
          placeholder="350000"
          suffix="/hari"
          error={errors.pricePerDay}
          required
        />
        {!statusLocked ? (
          <View style={{ gap: 6 }}>
            <AppText variant="label" style={{ marginLeft: 2 }}>
              Status
            </AppText>
            <OptionSelect
              options={CAR_STATUS_OPTIONS}
              value={status}
              onChange={setStatus}
            />
          </View>
        ) : (
          <AppText variant="caption" color={colors.muted}>
            Status mobil saat ini hanya bisa diubah lewat booking atau arsip.
          </AppText>
        )}
        <View style={styles.summaryStrip}>
          <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
            Estimasi sewa 3 hari
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(pricePerDay * 3)}</AppText>
        </View>
      </Card>

      {formError ? <InfoBanner tone="danger" title="Gagal menyimpan" message={formError} /> : null}

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title="Kuota Mobil Free Sudah Penuh"
        message="Paket Free hanya mendukung 5 mobil aktif. Upgrade ke Pro untuk menambah mobil tanpa batas."
        lockedFeature="Mobil tanpa batas"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  summaryStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerLink: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
});
