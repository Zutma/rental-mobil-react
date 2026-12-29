import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { OptionSelect } from "@/components/ui/Chips";
import { DateField } from "@/components/ui/DateField";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { NumericField, Stepper } from "@/components/ui/NumberField";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatRupiah } from "@/domain/format";
import { FUEL_OPTIONS, TRANSMISSION_OPTIONS } from "@/domain/labels";
import { countActiveCars, getPlanLimits } from "@/domain/plan";
import type { Car } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

export function CarForm({ car }: { car?: Car }) {
  const { business, businessCars, saveCar } = useApp();
  const toast = useToast();

  const [photos, setPhotos] = useState<string[]>(
    car?.photos?.length ? car.photos : car?.photoUri ? [car.photoUri] : [],
  );
  const [brand, setBrand] = useState(car?.brand ?? "");
  const [model, setModel] = useState(car?.model ?? "");
  const [year, setYear] = useState(car?.year ?? new Date().getFullYear());
  const [color, setColor] = useState(car?.color ?? "Putih");
  const [plate, setPlate] = useState(car?.plate ?? "");
  const [transmission, setTransmission] = useState<"Matic" | "Manual">(
    car?.transmission ?? "Matic",
  );
  const [fuel, setFuel] = useState<(typeof FUEL_OPTIONS)[number]>(car?.fuel ?? "Bensin");
  const [seats, setSeats] = useState(car?.seats ?? 7);
  const [pricePerDay, setPricePerDay] = useState(car?.pricePerDay ?? 0);
  const [deposit, setDeposit] = useState(car?.deposit ?? 0);
  const [stnkExpiry, setStnkExpiry] = useState<string | undefined>(car?.documents.stnkExpiry);
  const [taxExpiry, setTaxExpiry] = useState<string | undefined>(car?.documents.taxExpiry);
  const [insuranceExpiry, setInsuranceExpiry] = useState<string | undefined>(
    car?.documents.insuranceExpiry,
  );
  const [address, setAddress] = useState(car?.location.address ?? business?.address ?? "");
  const [latitude, setLatitude] = useState(String(car?.location.latitude ?? -6.2607));
  const [longitude, setLongitude] = useState(String(car?.location.longitude ?? 106.8139));
  const [notes, setNotes] = useState(car?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [paywallOpen, setPaywallOpen] = useState(false);

  const brands = business?.brands ?? [];
  const matchedBrand = brands.find(
    (b) => b.name.toLowerCase() === brand.trim().toLowerCase(),
  );
  const modelSuggestions = matchedBrand?.models ?? brands.flatMap((b) => b.models);

  const limitReached =
    !car &&
    countActiveCars(businessCars) >=
      getPlanLimits(business?.plan ?? "free", business?.trialEndsAt, new Date()).maxCars;

  const submit = () => {
    setFormError("");
    const errs: Record<string, string> = {};
    if (brand.trim().length < 2) errs.brand = "Merek wajib diisi.";
    if (model.trim().length < 1) errs.model = "Model wajib diisi.";
    if (!(year >= 1990 && year <= new Date().getFullYear() + 1)) {
      errs.year = `Tahun ${new Date().getFullYear() + 1} ke bawah.`;
    }
    if (plate.trim().length < 4) errs.plate = "Nomor pelat tidak valid.";
    if (pricePerDay <= 0) errs.pricePerDay = "Harga sewa per hari wajib diisi.";
    const lat = Number(latitude.replace(",", "."));
    const lng = Number(longitude.replace(",", "."));
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errs.latitude = "Latitude harus antara -90 dan 90.";
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errs.longitude = "Longitude harus antara -180 dan 180.";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.show("Periksa kembali data mobil.", "error");
      return;
    }

    const result = saveCar(
      {
        brand,
        model,
        year,
        color,
        plate,
        transmission,
        fuel,
        seats,
        pricePerDay,
        deposit,
        status: car?.status,
        photos,
        photoKey: car?.photoKey,
        documents: { stnkExpiry, taxExpiry, insuranceExpiry },
        address,
        latitude: lat,
        longitude: lng,
        notes,
      },
      car?.id,
    );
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
      toast.show("Mobil berhasil ditambahkan ke armada.");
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
          onPress={submit}
        />
      }
    >
      <AppHeader
        title={car ? "Edit Mobil" : "Tambah Mobil"}
        subtitle={car ? `${car.brand} ${car.model} · ${car.plate}` : "Lengkapi data kendaraan untuk armada"}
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
          <AppText variant="h3">Foto kendaraan</AppText>
        </View>
        {car?.photoKey && photos.length === 0 ? (
          <InfoBanner
            tone="neutral"
            message="Foto demo pabrikan tetap dipakai selama Anda tidak menambahkan foto baru."
          />
        ) : null}
        <PhotoPicker
          photos={photos}
          onChange={setPhotos}
          max={4}
          allowSample
          hint="Opsional. Tambahkan foto tampak depan/samping agar mudah dikenali."
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="car-sport-outline" size={32} iconSize={17} />
          <AppText variant="h3">Identitas mobil</AppText>
        </View>
        <View>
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {brands.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => setBrand(b.name)}
                style={[styles.suggestChip, brand === b.name ? styles.suggestChipActive : null]}
                accessibilityRole="button"
                accessibilityLabel={`Pilih merek ${b.name}`}
              >
                <AppText variant="tiny" weight="semibold" color={brand === b.name ? colors.primaryDark : colors.muted}>
                  {b.name}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <View>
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
          {brand.trim().length > 0 && modelSuggestions.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {modelSuggestions.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setModel(m)}
                  style={[styles.suggestChip, model === m ? styles.suggestChipActive : null]}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih model ${m}`}
                >
                  <AppText variant="tiny" weight="semibold" color={model === m ? colors.primaryDark : colors.muted}>
                    {m}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <NumericField
              label="Tahun"
              value={year}
              onChange={(value) => {
                setYear(value);
                setErrors((e) => ({ ...e, year: "" }));
              }}
              placeholder="2023"
              error={errors.year}
              required
            />
          </View>
          <Input
            containerStyle={{ flex: 1 }}
            label="Warna"
            placeholder="Putih"
            value={color}
            onChangeText={setColor}
            autoCapitalize="words"
          />
        </View>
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
          hint="Gunakan format pelat Indonesia, contoh: B 1455 TYZ."
          required
        />
        <View style={{ gap: 6 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Transmisi
          </AppText>
          <OptionSelect
            options={TRANSMISSION_OPTIONS.map((t) => ({ value: t, label: t }))}
            value={transmission}
            onChange={setTransmission}
          />
        </View>
        <View style={{ gap: 6 }}>
          <AppText variant="label" style={{ marginLeft: 2 }}>
            Bahan bakar
          </AppText>
          <OptionSelect
            options={FUEL_OPTIONS.map((f) => ({ value: f, label: f }))}
            value={fuel}
            onChange={setFuel}
          />
        </View>
        <View style={styles.stepperRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Jumlah kursi</AppText>
            <AppText variant="caption" color={colors.muted}>
              Termasuk kursi pengemudi
            </AppText>
          </View>
          <Stepper value={seats} onChange={setSeats} min={2} max={20} step={1} suffix=" kursi" />
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="pricetag-outline" size={32} iconSize={17} />
          <AppText variant="h3">Harga sewa & deposit</AppText>
        </View>
        <NumericField
          label="Harga sewa per hari"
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
        <NumericField
          label="Deposit jaminan"
          value={deposit}
          onChange={setDeposit}
          placeholder="0"
          suffix=""
        />
        <View style={styles.summaryStrip}>
          <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
            Estimasi sewa 3 hari
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(pricePerDay * 3)}</AppText>
        </View>
        <AppText variant="caption" color={colors.muted}>
          Deposit ditahan terpisah dan tidak dihitung sebagai pendapatan sampai dipakai untuk biaya
          tambahan saat check-in.
        </AppText>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="document-text-outline" size={32} iconSize={17} />
          <AppText variant="h3">Dokumen & masa berlaku</AppText>
        </View>
        <DateField
          label="Masa berlaku STNK"
          value={stnkExpiry}
          onChange={setStnkExpiry}
          placeholder="Pilih tanggal kedaluwarsa STNK"
          clearable
        />
        <DateField
          label="Masa berlaku pajak kendaraan"
          value={taxExpiry}
          onChange={setTaxExpiry}
          placeholder="Pilih tanggal kedaluwarsa pajak"
          clearable
        />
        <DateField
          label="Masa berlaku asuransi"
          value={insuranceExpiry}
          onChange={setInsuranceExpiry}
          placeholder="Pilih tanggal kedaluwarsa asuransi"
          clearable
        />
        <AppText variant="caption" color={colors.muted}>
          Pengingat akan muncul di Beranda bila dokumen kedaluwarsa dalam 30 hari ke depan.
        </AppText>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="location-outline" size={32} iconSize={17} />
          <AppText variant="h3">Lokasi & catatan</AppText>
        </View>
        <Input
          label="Alamat lokasi mobil"
          placeholder="Contoh: Jl. Kemang Raya No. 18, Jakarta Selatan"
          value={address}
          onChangeText={setAddress}
          icon="location-outline"
          multiline
        />
        <View style={styles.row2}>
          <Input
            containerStyle={{ flex: 1 }}
            label="Latitude"
            placeholder="-6.2607"
            value={latitude}
            onChangeText={(text) => {
              setLatitude(text);
              setErrors((e) => ({ ...e, latitude: "" }));
            }}
            keyboardType="numbers-and-punctuation"
            error={errors.latitude}
          />
          <Input
            containerStyle={{ flex: 1 }}
            label="Longitude"
            placeholder="106.8139"
            value={longitude}
            onChangeText={(text) => {
              setLongitude(text);
              setErrors((e) => ({ ...e, longitude: "" }));
            }}
            keyboardType="numbers-and-punctuation"
            error={errors.longitude}
          />
        </View>
        <AppText variant="caption" color={colors.muted}>
          Koordinat dipakai untuk menampilkan pin mobil di peta simulasi. Untuk pelacakan nyata,
          dibutuhkan perangkat GPS yang terhubung ke server.
        </AppText>
        <Input
          label="Catatan internal (opsional)"
          placeholder="Contoh: kunci cadangan di laci meja kantor"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {formError ? (
        <InfoBanner tone="danger" title="Gagal menyimpan" message={formError} />
      ) : null}

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title="Kuota Mobil Free Sudah Penuh"
        message="Paket Free hanya mendukung 5 mobil aktif. Upgrade ke Pro untuk menambah mobil tanpa batas."
        lockedFeature="Mobil tanpa batas + live GPS"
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
  row2: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  chipRow: {
    gap: 6,
    paddingTop: 7,
    paddingRight: 8,
  },
  suggestChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  suggestChipActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
