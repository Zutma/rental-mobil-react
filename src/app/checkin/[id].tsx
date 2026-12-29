import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, Divider } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox } from "@/components/ui/Layout";
import { FuelBar, NumericField, Stepper } from "@/components/ui/NumberField";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import { EXTRA_KM_FEE, INCLUDED_KM_PER_DAY, LATE_FEE_RATE_PER_HOUR } from "@/domain/constants";
import { addHours } from "@/domain/date";
import { formatDateRange, formatDateTime, formatRupiah, formatTime } from "@/domain/format";
import { calculateCheckinFees } from "@/domain/pricing";
import { useApp } from "@/store/AppProvider";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";

type ReturnMode = "now" | "late1" | "late2" | "late3";

const RETURN_MODES: { value: ReturnMode; label: string; hoursLate: number }[] = [
  { value: "now", label: "Sekarang", hoursLate: 0 },
  { value: "late1", label: "Telat 1 jam", hoursLate: 1 },
  { value: "late2", label: "Telat 2 jam", hoursLate: 2 },
  { value: "late3", label: "Telat 3 jam", hoursLate: 3 },
];

const FUEL_PRESETS = [50000, 100000, 150000];
const DAMAGE_PRESETS = [100000, 250000, 500000];

export default function CheckinScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { businessBookings, businessCars, businessCustomers, businessPayments, checkinBooking } =
    useApp();
  const toast = useToast();

  const booking = businessBookings.find((b) => b.id === id);
  const startOdometer = booking?.checkout?.odometer ?? 0;

  const [odometer, setOdometer] = useState(startOdometer);
  const [fuelPercent, setFuelPercent] = useState(booking?.checkout?.fuelPercent ?? 80);
  const [returnMode, setReturnMode] = useState<ReturnMode>("now");
  const [photos, setPhotos] = useState<string[]>([]);
  const [fuelFee, setFuelFee] = useState(0);
  const [damageFee, setDamageFee] = useState(0);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const now = useMemo(() => new Date(), [returnMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const returnAtFor = (mode: ReturnMode): Date => {
    const preset = RETURN_MODES.find((m) => m.value === mode);
    if (!preset || preset.hoursLate === 0 || !booking) return new Date();
    return addHours(booking.endAt, preset.hoursLate);
  };

  const live = useMemo(() => {
    if (!booking || !booking.checkout) return null;
    const totals = bookingTotals(booking, businessPayments);
    const actualReturnAt = returnAtFor(returnMode);
    const fees = calculateCheckinFees({
      pricePerDay: booking.pricePerDay,
      durationDays: booking.durationDays,
      startOdometer: booking.checkout.odometer,
      endOdometer: odometer,
      scheduledEndAt: booking.endAt,
      actualReturnAt,
      fuelFee,
      damageFee,
      depositHeld: totals.depositPaid,
    });
    const drivenKm = Math.max(0, odometer - booking.checkout.odometer);
    const includedKm = INCLUDED_KM_PER_DAY * Math.max(1, booking.durationDays);
    const overDeposit = Math.max(0, fees.totalAdditional - fees.depositUsed);
    return {
      totals,
      actualReturnAt,
      fees,
      drivenKm,
      includedKm,
      overDeposit,
      finalRemaining: totals.remaining + overDeposit,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking, businessPayments, damageFee, fuelFee, odometer, returnMode]);

  if (!booking) {
    return (
      <Screen>
        <AppHeader title="Check-in Mobil" />
        <EmptyState
          icon="log-in-outline"
          title="Booking tidak ditemukan"
          description="Data booking tidak tersedia atau bukan milik bisnis ini."
          actionLabel="Kembali"
          onAction={() => router.replace("/booking")}
        />
      </Screen>
    );
  }

  const car = bookingCar(businessCars, booking.carId);
  const customer = bookingCustomer(businessCustomers, booking.customerId);
  const checkout = booking.checkout;

  if (booking.status !== "sedang_berjalan" || !checkout) {
    const belumCheckout = booking.status === "akan_datang";
    return (
      <Screen>
        <AppHeader title="Check-in Mobil" subtitle={booking.code} />
        <EmptyState
          icon={belumCheckout ? "log-out-outline" : "log-in-outline"}
          title={
            belumCheckout
              ? "Mobil belum di-check-out"
              : booking.status === "selesai"
                ? "Booking sudah selesai"
                : "Check-in tidak tersedia"
          }
          description={
            belumCheckout
              ? "Lakukan check-out terlebih dahulu saat mobil diserahkan ke pelanggan."
              : booking.status === "selesai"
                ? "Mobil sudah dikembalikan dan booking telah ditutup."
                : "Booking yang dibatalkan tidak dapat di-check-in."
          }
          actionLabel={belumCheckout ? "Lanjut ke Check-out" : "Lihat Detail Booking"}
          onAction={() =>
            belumCheckout
              ? router.replace(`/checkout/${booking.id}`)
              : router.replace(`/booking-detail/${booking.id}`)
          }
        />
      </Screen>
    );
  }

  const liveData = live!;
  const { fees } = liveData;

  const modePreview = (mode: ReturnMode): number => {
    return calculateCheckinFees({
      pricePerDay: booking.pricePerDay,
      durationDays: booking.durationDays,
      startOdometer: checkout.odometer,
      endOdometer: Math.max(odometer, checkout.odometer),
      scheduledEndAt: booking.endAt,
      actualReturnAt: returnAtFor(mode),
      fuelFee,
      damageFee,
      depositHeld: liveData.totals.depositPaid,
    }).lateFee;
  };

  const odometerError =
    errors.odometer ??
    (odometer < checkout.odometer
      ? `Tidak boleh kurang dari odometer check-out (${checkout.odometer.toLocaleString("id-ID")} km).`
      : undefined);

  const submit = () => {
    setFormError("");
    const errs: Record<string, string> = {};
    if (odometer < checkout.odometer) {
      errs.odometer = `Odometer akhir tidak boleh kurang dari ${checkout.odometer.toLocaleString("id-ID")} km.`;
    }
    if (photos.length < 1) errs.photos = "Tambahkan minimal 1 foto kondisi mobil saat dikembalikan.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError("Lengkapi data check-in yang ditandai merah.");
      toast.show("Lengkapi data check-in terlebih dahulu.", "error");
      return;
    }
    const actualReturnAt =
      returnMode === "now" ? new Date().toISOString() : returnAtFor(returnMode).toISOString();
    const result = checkinBooking(booking.id, {
      odometer,
      fuelPercent,
      photos,
      actualReturnAt,
      fuelFee,
      damageFee,
      notes: notes.trim() || undefined,
    });
    if (!result.ok) {
      setFormError(result.error ?? "Gagal melakukan check-in.");
      toast.show(result.error ?? "Gagal melakukan check-in.", "error");
      return;
    }
    toast.show("Check-in berhasil. Mobil kembali tersedia.");
    router.replace(`/booking-detail/${booking.id}`);
  };

  return (
    <Screen
      footer={<Button label="Selesaikan Booking" icon="checkmark-done-outline" size="lg" onPress={submit} />}
    >
      <AppHeader title="Check-in Mobil" subtitle={`${booking.code} · pengembalian kendaraan`} />

      {/* Ringkasan */}
      <Card style={{ gap: 11 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
          {car ? (
            <CarPhoto
              car={car}
              height={58}
              rounded={radius.md}
              style={{ width: 78 }}
              contentFit={car.photoKey ? "cover" : "contain"}
            />
          ) : (
            <IconBox name="car-outline" size={56} iconSize={26} tone="neutral" />
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="title" numberOfLines={1}>
              {car ? `${car.brand} ${car.model}` : "Mobil tidak ditemukan"}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {car ? `${car.plate} · ${car.transmission}` : booking.code}
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 }}>
              <Ionicons name="calendar-outline" size={13} color={colors.muted} />
              <AppText variant="caption" color={colors.muted}>
                {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.infoStrip}>
          <Avatar name={customer?.name ?? "Pelanggan"} size={36} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="smallStrong">{customer?.name ?? "Pelanggan"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              Penyewa · {customer?.phone ?? "-"}
            </AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Jadwal kembali
            </AppText>
            <AppText variant="smallStrong">{formatDateTime(booking.endAt)}</AppText>
          </View>
        </View>

        <View style={styles.gridRow}>
          <View style={styles.gridItem}>
            <AppText variant="tiny" color={colors.muted}>
              Odometer check-out
            </AppText>
            <AppText variant="title">{checkout.odometer.toLocaleString("id-ID")} km</AppText>
          </View>
          <View style={styles.gridItem}>
            <AppText variant="tiny" color={colors.muted}>
              BBM check-out
            </AppText>
            <AppText variant="title">{checkout.fuelPercent}%</AppText>
          </View>
          <View style={styles.gridItem}>
            <AppText variant="tiny" color={colors.muted}>
              Deposit ditahan
            </AppText>
            <AppText variant="title">{formatRupiah(liveData.totals.depositPaid)}</AppText>
          </View>
        </View>
        <AppText variant="caption" color={colors.muted}>
          Diserahkan {formatDateTime(checkout.at)} · ditandatangani {checkout.signedBy}
        </AppText>
      </Card>

      {/* Odometer & BBM */}
      <Card style={{ gap: 14 }}>
        <View style={styles.cardHead}>
          <IconBox name="speedometer-outline" size={32} iconSize={17} />
          <AppText variant="h3">Odometer & bahan bakar kembali</AppText>
        </View>
        <NumericField
          label="Odometer akhir"
          value={odometer}
          onChange={(value) => {
            setOdometer(value);
            setErrors((e) => ({ ...e, odometer: "" }));
          }}
          placeholder={String(checkout.odometer)}
          suffix="km"
          error={odometerError}
          required
        />
        <View style={styles.distanceStrip}>
          <Ionicons name="navigate-outline" size={16} color={colors.primaryDark} />
          <AppText variant="small" color={colors.primaryDark} style={{ flex: 1 }}>
            Jarak tempuh {liveData.drivenKm.toLocaleString("id-ID")} km · termasuk{" "}
            {liveData.includedKm.toLocaleString("id-ID")} km ({INCLUDED_KM_PER_DAY} km/hari)
          </AppText>
        </View>
        {fees.extraKm > 0 ? (
          <InfoBanner
            tone="warning"
            icon="alert-circle-outline"
            title={`Km lebih ${fees.extraKm.toLocaleString("id-ID")} km`}
            message={`Dihitung ${formatRupiah(EXTRA_KM_FEE)}/km = ${formatRupiah(fees.extraKmFee)}.`}
          />
        ) : null}

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="label">Level bahan bakar kembali</AppText>
              <AppText variant="caption" color={colors.muted}>
                Bandingkan dengan {checkout.fuelPercent}% saat check-out
              </AppText>
            </View>
            <Stepper
              value={fuelPercent}
              onChange={setFuelPercent}
              min={0}
              max={100}
              step={10}
              suffix="%"
            />
          </View>
          <FuelBar percent={fuelPercent} />
        </View>
      </Card>

      {/* Waktu kembali */}
      <Card style={{ gap: 10 }}>
        <View style={styles.cardHead}>
          <IconBox name="time-outline" size={32} iconSize={17} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">Waktu pengembalian</AppText>
            <AppText variant="caption" color={colors.muted}>
              Jadwal sewa berakhir {formatDateTime(booking.endAt)}
            </AppText>
          </View>
        </View>

        {RETURN_MODES.map((mode) => {
          const active = returnMode === mode.value;
          const at = mode.value === "now" ? now : addHours(booking.endAt, mode.hoursLate);
          const previewFee = modePreview(mode.value);
          return (
            <Pressable
              key={mode.value}
              onPress={() => setReturnMode(mode.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${mode.label}, ${formatDateTime(at)}`}
              style={[styles.modeCard, active ? styles.modeCardActive : null]}
            >
              <View style={[styles.radioOuter, active ? { borderColor: colors.primary } : null]}>
                {active ? <View style={styles.radioInner} /> : null}
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong" color={active ? colors.primaryDark : colors.text}>
                  {mode.label}
                </AppText>
                <AppText variant="caption" color={colors.muted}>
                  {mode.value === "now"
                    ? `Dikembalikan sekarang · ${formatDateTime(at)}`
                    : `Dikembalikan pukul ${formatTime(at)} (${mode.hoursLate} jam setelah jadwal)`}
                </AppText>
              </View>
              {previewFee > 0 ? (
                <View style={{ alignItems: "flex-end", gap: 1 }}>
                  <AppText variant="caption" color={colors.muted}>
                    Denda
                  </AppText>
                  <AppText variant="smallStrong" color={colors.danger}>
                    {formatRupiah(previewFee)}
                  </AppText>
                </View>
              ) : (
                <AppText variant="caption" color={colors.success} weight="semibold">
                  Tanpa denda
                </AppText>
              )}
            </Pressable>
          );
        })}
        <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
          Denda keterlambatan {Math.round(LATE_FEE_RATE_PER_HOUR * 100)}% dari harga sewa per hari untuk
          setiap jam telat (dibulatkan ke atas), maksimal 1× harga sewa per hari. Opsi Telat 1–3 jam
          dipakai untuk simulasi demo perhitungan denda.
        </AppText>
      </Card>

      {/* Biaya tambahan */}
      <Card style={{ gap: 14 }}>
        <View style={styles.cardHead}>
          <IconBox name="receipt-outline" size={32} iconSize={17} />
          <AppText variant="h3">Biaya BBM & kerusakan</AppText>
        </View>

        <View style={{ gap: 8 }}>
          <NumericField
            label="Biaya pengisian BBM"
            value={fuelFee}
            onChange={setFuelFee}
            placeholder="0"
            suffix=""
          />
          <View style={styles.presetRow}>
            <PresetChip label="Tidak ada" active={fuelFee === 0} onPress={() => setFuelFee(0)} />
            {FUEL_PRESETS.map((value) => (
              <PresetChip
                key={value}
                label={formatRupiah(value)}
                active={fuelFee === value}
                onPress={() => setFuelFee(value)}
              />
            ))}
          </View>
          <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
            Isi selisih BBM yang perlu diganti pelanggan (misal tangki kembali lebih rendah dari saat
            check-out).
          </AppText>
        </View>

        <Divider />

        <View style={{ gap: 8 }}>
          <NumericField
            label="Biaya kerusakan / kebersihan"
            value={damageFee}
            onChange={setDamageFee}
            placeholder="0"
            suffix=""
          />
          <View style={styles.presetRow}>
            <PresetChip label="Tidak ada" active={damageFee === 0} onPress={() => setDamageFee(0)} />
            {DAMAGE_PRESETS.map((value) => (
              <PresetChip
                key={value}
                label={formatRupiah(value)}
                active={damageFee === value}
                onPress={() => setDamageFee(value)}
              />
            ))}
          </View>
          <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
            Estimasi biaya perbaikan atau pembersihan akibat kerusakan yang terjadi selama sewa.
          </AppText>
        </View>
      </Card>

      {/* Foto */}
      <Card style={{ gap: 12 }}>
        <View style={styles.cardHead}>
          <IconBox name="camera-outline" size={32} iconSize={17} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">Foto kondisi pengembalian</AppText>
            <AppText variant="caption" color={colors.muted}>
              Minimal 1 foto · maksimal 4 foto
            </AppText>
          </View>
          <AppText variant="caption" color={colors.muted}>
            {photos.length}/4
          </AppText>
        </View>
        <PhotoPicker
          photos={photos}
          onChange={(next) => {
            setPhotos(next);
            setErrors((e) => ({ ...e, photos: "" }));
          }}
          max={4}
          allowSample
          hint="Ambil foto lewat kamera, pilih dari galeri, atau pakai foto contoh untuk demo."
        />
        {errors.photos ? (
          <AppText variant="caption" color={colors.danger} style={{ paddingHorizontal: 2 }}>
            {errors.photos}
          </AppText>
        ) : null}
      </Card>

      {/* Ringkasan biaya akhir */}
      <Card style={{ gap: 9 }}>
        <View style={styles.cardHead}>
          <IconBox name="calculator-outline" size={32} iconSize={17} />
          <AppText variant="h3">Ringkasan biaya akhir</AppText>
        </View>

        <Row
          label="Keterlambatan"
          value={
            fees.lateHours > 0
              ? `${fees.lateHours >= 24 ? `${(fees.lateHours / 24).toFixed(1)} hari` : `${fees.lateHours.toFixed(1)} jam`}`
              : "Tidak telat"
          }
        />
        <Row
          label="Denda keterlambatan"
          value={formatRupiah(fees.lateFee)}
          muted={fees.lateFee === 0}
        />
        <Row
          label={`Km lebih${fees.extraKm > 0 ? ` (${fees.extraKm.toLocaleString("id-ID")} km)` : ""}`}
          value={formatRupiah(fees.extraKmFee)}
          muted={fees.extraKmFee === 0}
        />
        <Row label="Biaya BBM" value={formatRupiah(fuelFee)} muted={fuelFee === 0} />
        <Row label="Biaya kerusakan" value={formatRupiah(damageFee)} muted={damageFee === 0} />
        <Divider />
        <Row label="Total biaya tambahan" value={formatRupiah(fees.totalAdditional)} strong />

        <View style={styles.depositBox}>
          <Row label="Deposit ditahan" value={formatRupiah(liveData.totals.depositPaid)} />
          <Row
            label="Deposit dipakai untuk biaya"
            value={`-${formatRupiah(fees.depositUsed)}`}
            valueColor={colors.info}
          />
          <View style={styles.dividerThin} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <AppText variant="smallStrong" color={colors.success} style={{ flex: 1 }}>
              Deposit dikembalikan ke pelanggan
            </AppText>
            <AppText variant="title" color={colors.success}>
              {formatRupiah(fees.depositReturned)}
            </AppText>
          </View>
        </View>

        {liveData.overDeposit > 0 ? (
          <InfoBanner
            tone="warning"
            icon="alert-circle-outline"
            title={`Biaya tambahan melebihi deposit ${formatRupiah(liveData.overDeposit)}`}
            message="Kelebihan biaya otomatis masuk ke sisa tagihan booking dan dapat dicatat pelunasannya setelah check-in."
          />
        ) : null}
        {liveData.totals.remaining > 0 ? (
          <Row
            label="Sisa tagihan sewa sebelum check-in"
            value={formatRupiah(liveData.totals.remaining)}
          />
        ) : null}
        <View style={styles.finalBox}>
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="smallStrong">Sisa tagihan setelah check-in</AppText>
            <AppText variant="caption" color={colors.muted}>
              {liveData.finalRemaining > 0
                ? "Dapat dilunasi setelah proses check-in selesai"
                : "Tidak ada tunggakan setelah deposit diperhitungkan"}
            </AppText>
          </View>
          <AppText
            variant="h3"
            color={liveData.finalRemaining > 0 ? colors.warning : colors.success}
          >
            {formatRupiah(liveData.finalRemaining)}
          </AppText>
        </View>
      </Card>

      {/* Catatan */}
      <Card style={{ gap: 12 }}>
        <View style={styles.cardHead}>
          <IconBox name="document-text-outline" size={32} iconSize={17} />
          <AppText variant="h3">Catatan check-in</AppText>
        </View>
        <Input
          label="Catatan kondisi (opsional)"
          placeholder="Contoh: BBM berkurang 2 bar, tidak ada kerusakan baru"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {formError ? (
        <InfoBanner tone="danger" title="Check-in belum lengkap" message={formError} />
      ) : null}

      <InfoBanner
        tone="info"
        icon="information-circle-outline"
        message="Setelah check-in, booking berstatus Selesai dan mobil kembali Tersedia. Deposit yang terpakai dihitung sebagai pendapatan; sisa deposit dikembalikan ke pelanggan sesuai kesepakatan."
      />
    </Screen>
  );
}

function PresetChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Biaya ${label}`}
      style={[styles.presetChip, active ? styles.presetChipActive : null]}
    >
      <AppText variant="tiny" weight="semibold" color={active ? colors.primaryDark : colors.muted}>
        {label}
      </AppText>
    </Pressable>
  );
}

function Row({
  label,
  value,
  strong = false,
  muted = false,
  valueColor,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
  valueColor?: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <AppText
        variant={strong ? "bodyStrong" : "small"}
        color={muted ? colors.subtle : strong ? colors.text : colors.muted}
        style={{ flex: 1 }}
      >
        {label}
      </AppText>
      <AppText
        variant={strong ? "bodyStrong" : "small"}
        color={valueColor ?? (muted ? colors.subtle : colors.text)}
      >
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  infoStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  gridRow: {
    flexDirection: "row",
    gap: 8,
  },
  gridItem: {
    flex: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  distanceStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  modeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modeCardActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  presetChipActive: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  depositBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
    gap: 7,
    marginTop: 2,
  },
  dividerThin: {
    height: 1,
    backgroundColor: colors.border,
  },
  finalBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
});
