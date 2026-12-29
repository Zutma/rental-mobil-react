import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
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
import { formatDateRange, formatDateTime, formatRupiah } from "@/domain/format";
import { useApp } from "@/store/AppProvider";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { PaymentSheet } from "@/features/bookings/PaymentSheet";

type ChecklistKey = "stnk" | "kunci" | "banSerep" | "dongkrak" | "toolkit";

const CHECKLIST_ITEMS: { key: ChecklistKey; label: string; hint: string }[] = [
  { key: "stnk", label: "STNK", hint: "STNK asli di dalam mobil" },
  { key: "kunci", label: "Kunci", hint: "Kunci utama + cadangan" },
  { key: "banSerep", label: "Ban serep", hint: "Ban cadangan lengkap" },
  { key: "dongkrak", label: "Dongkrak", hint: "Dongkrak & tuas" },
  { key: "toolkit", label: "Toolkit", hint: "Kunci roda & toolkit" },
];

const EMPTY_CHECKLIST: Record<ChecklistKey, boolean> = {
  stnk: false,
  kunci: false,
  banSerep: false,
  dongkrak: false,
  toolkit: false,
};

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { businessBookings, businessCars, businessCustomers, businessPayments, checkoutBooking } =
    useApp();
  const toast = useToast();

  const booking = businessBookings.find((b) => b.id === id);

  const suggestedOdometer = useMemo(() => {
    if (!booking) return 0;
    const previous = businessBookings
      .filter((b) => b.carId === booking.carId && b.id !== booking.id && b.checkin)
      .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime())[0];
    return previous?.checkin?.odometer ?? 0;
  }, [booking, businessBookings]);

  const [odometer, setOdometer] = useState(suggestedOdometer > 0 ? suggestedOdometer + 10 : 0);
  const [fuelPercent, setFuelPercent] = useState(80);
  const [photos, setPhotos] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<Record<ChecklistKey, boolean>>(EMPTY_CHECKLIST);
  const [signedBy, setSignedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);

  if (!booking) {
    return (
      <Screen>
        <AppHeader title="Check-out Mobil" />
        <EmptyState
          icon="log-out-outline"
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
  const totals = bookingTotals(booking, businessPayments);

  if (booking.status !== "akan_datang") {
    const reason =
      booking.status === "menunggu_bayar"
        ? "Booking masih Menunggu Bayar. Catat DP atau pelunasan terlebih dahulu sebelum check-out."
        : booking.status === "sedang_berjalan"
          ? "Booking ini sudah di-check-out. Lanjutkan ke halaman check-in saat mobil dikembalikan."
          : booking.status === "selesai"
            ? "Booking ini sudah selesai."
            : "Booking ini sudah dibatalkan.";
    return (
      <Screen>
        <AppHeader title="Check-out Mobil" subtitle={booking.code} />
        <EmptyState
          icon={booking.status === "menunggu_bayar" ? "wallet-outline" : "log-out-outline"}
          title={
            booking.status === "menunggu_bayar"
              ? "Belum bisa check-out"
              : booking.status === "sedang_berjalan"
                ? "Mobil sudah diserahkan"
                : "Check-out tidak tersedia"
          }
          description={reason}
          actionLabel="Lihat Detail Booking"
          onAction={() => router.replace(`/booking-detail/${booking.id}`)}
        />
      </Screen>
    );
  }

  const selectedCount = CHECKLIST_ITEMS.filter((item) => checklist[item.key]).length;
  const allChecked = selectedCount === CHECKLIST_ITEMS.length;

  const toggleAll = () => {
    const next = !allChecked;
    setChecklist({
      stnk: next,
      kunci: next,
      banSerep: next,
      dongkrak: next,
      toolkit: next,
    });
    if (next) setErrors((e) => ({ ...e, checklist: "" }));
  };

  const setItem = (key: ChecklistKey, value: boolean) => {
    setChecklist((prev) => ({ ...prev, [key]: value }));
    setErrors((e) => ({ ...e, checklist: "" }));
  };

  const submit = () => {
    setFormError("");
    const errs: Record<string, string> = {};
    if (!(odometer > 0)) errs.odometer = "Odometer awal wajib diisi (dalam km).";
    if (photos.length < 1) errs.photos = "Tambahkan minimal 1 foto kondisi mobil.";
    if (!allChecked) errs.checklist = "Centang semua kelengkapan sebelum menyerahkan mobil.";
    if (signedBy.trim().length < 2) errs.signedBy = "Nama penerima wajib diisi sebagai tanda tangan.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError("Lengkapi data check-out yang ditandai merah.");
      toast.show("Lengkapi data check-out terlebih dahulu.", "error");
      return;
    }
    const result = checkoutBooking(booking.id, {
      odometer,
      fuelPercent,
      photos,
      checklist,
      signedBy,
      notes: notes.trim() || undefined,
    });
    if (!result.ok) {
      setFormError(result.error ?? "Gagal melakukan check-out.");
      toast.show(result.error ?? "Gagal melakukan check-out.", "error");
      return;
    }
    toast.show("Check-out berhasil. Mobil berstatus Disewa.");
    router.replace(`/booking-detail/${booking.id}`);
  };

  return (
    <Screen
      footer={
        <Button label="Serahkan Mobil" icon="log-out-outline" size="lg" onPress={submit} />
      }
    >
      <AppHeader title="Check-out Mobil" subtitle={`${booking.code} · serah terima kunci`} />

      {/* Ringkasan booking */}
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
                {formatDateRange(booking.startAt, booking.endAt)} · ambil{" "}
                {formatDateTime(booking.startAt)}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.customerStrip}>
          <Avatar name={customer?.name ?? "Pelanggan"} size={36} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="smallStrong">{customer?.name ?? "Pelanggan"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              Penerima kendaraan
            </AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 1 }}>
            <AppText variant="caption" color={colors.muted}>
              Total tagihan
            </AppText>
            <AppText variant="bodyStrong">{formatRupiah(totals.billDue)}</AppText>
          </View>
        </View>

        {totals.remaining > 0 ? (
          <InfoBanner
            tone="warning"
            icon="alert-circle-outline"
            title={`Sisa tagihan ${formatRupiah(totals.remaining)}`}
            message="Anda tetap dapat menyerahkan mobil, tetapi sebaiknya catat pelunasan terlebih dahulu."
            right={
              <Pressable
                onPress={() => setPaymentOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Catat pembayaran"
                style={styles.bannerLink}
              >
                <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                  Catat
                </AppText>
              </Pressable>
            }
          />
        ) : (
          <View style={styles.paidStrip}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <AppText variant="smallStrong" color={colors.success}>
              Tagihan sudah lunas
            </AppText>
            {totals.depositPaid > 0 ? (
              <AppText variant="caption" color={colors.muted} style={{ marginLeft: "auto" }}>
                Deposit ditahan {formatRupiah(totals.depositPaid)}
              </AppText>
            ) : null}
          </View>
        )}
      </Card>

      {/* Odometer & BBM */}
      <Card style={{ gap: 14 }}>
        <View style={styles.cardHead}>
          <IconBox name="speedometer-outline" size={32} iconSize={17} />
          <AppText variant="h3">Odometer & bahan bakar</AppText>
        </View>
        <NumericField
          label="Odometer awal"
          value={odometer}
          onChange={(value) => {
            setOdometer(value);
            setErrors((e) => ({ ...e, odometer: "" }));
          }}
          placeholder={suggestedOdometer > 0 ? String(suggestedOdometer) : "Contoh: 45000"}
          suffix="km"
          error={errors.odometer}
          required
        />
        <AppText variant="caption" color={colors.muted} style={{ marginTop: -8, paddingHorizontal: 2 }}>
          Catat angka pada panel odometer sebelum mobil diserahkan.{" "}
          {suggestedOdometer > 0
            ? `Saran dari check-in sebelumnya: ${suggestedOdometer.toLocaleString("id-ID")} km.`
            : "Angka ini menjadi acuan perhitungan kilometer saat check-in."}
        </AppText>

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="label">Level bahan bakar</AppText>
              <AppText variant="caption" color={colors.muted}>
                Perkiraan isi tangki saat diserahkan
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
          <AppText variant="caption" color={colors.muted} style={{ paddingHorizontal: 2 }}>
            {fuelPercent}% · {fuelPercent >= 80 ? "Tangki hampir penuh" : fuelPercent >= 40 ? "Tangki setengah terisi" : "Tangki perlu diisi"}
          </AppText>
        </View>
      </Card>

      {/* Foto */}
      <Card style={{ gap: 12 }}>
        <View style={styles.cardHead}>
          <IconBox name="camera-outline" size={32} iconSize={17} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">Foto kondisi mobil</AppText>
            <AppText variant="caption" color={colors.muted}>
              Depan, belakang, kiri, kanan · minimal 1 foto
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

      {/* Checklist */}
      <Card style={{ gap: 10 }}>
        <View style={styles.cardHead}>
          <IconBox name="list-outline" size={32} iconSize={17} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">Kelengkapan mobil</AppText>
            <AppText variant="caption" color={colors.muted}>
              {selectedCount}/{CHECKLIST_ITEMS.length} item dicentang
            </AppText>
          </View>
          <Button
            label={allChecked ? "Kosongkan" : "Semua Lengkap"}
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={toggleAll}
          />
        </View>

        <View style={{ gap: 2 }}>
          {CHECKLIST_ITEMS.map((item) => (
            <View
              key={item.key}
              style={[
                styles.checkRow,
                checklist[item.key] ? { backgroundColor: colors.successBg } : null,
              ]}
            >
              <Checkbox
                checked={checklist[item.key]}
                onChange={(value) => setItem(item.key, value)}
                label={
                  <View style={{ gap: 1 }}>
                    <AppText variant="smallStrong">{item.label}</AppText>
                    <AppText variant="caption" color={colors.muted}>
                      {item.hint}
                    </AppText>
                  </View>
                }
              />
            </View>
          ))}
        </View>
        {errors.checklist ? (
          <AppText variant="caption" color={colors.danger} style={{ paddingHorizontal: 2 }}>
            {errors.checklist}
          </AppText>
        ) : null}
      </Card>

      {/* Tanda tangan */}
      <Card style={{ gap: 14 }}>
        <View style={styles.cardHead}>
          <IconBox name="create-outline" size={32} iconSize={17} />
          <AppText variant="h3">Tanda tangan & catatan</AppText>
        </View>
        <Input
          label="Nama penerima (tanda tangan digital)"
          placeholder="Contoh: Reza Mahendra"
          value={signedBy}
          onChangeText={(text) => {
            setSignedBy(text);
            setErrors((e) => ({ ...e, signedBy: "" }));
          }}
          error={errors.signedBy}
          autoCapitalize="words"
          hint="Dengan mengetik nama, penerima menyatakan telah memeriksa kondisi mobil dan kelengkapannya."
          required
        />
        <Input
          label="Catatan kondisi (opsional)"
          placeholder="Contoh: ada baret halus di bumper belakang, BBM penuh"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {formError ? (
        <InfoBanner tone="danger" title="Check-out belum lengkap" message={formError} />
      ) : null}

      <InfoBanner
        tone="info"
        icon="information-circle-outline"
        message="Setelah check-out, status booking menjadi Sedang Berjalan dan mobil berstatus Disewa. Saat mobil dikembalikan, lakukan check-in untuk menghitung denda telat, km lebih, BBM, kerusakan, dan pengembalian deposit."
      />

      <PaymentSheet
        visible={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        booking={booking}
        suggestedDeposit={car?.deposit ?? 0}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  customerStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  bannerLink: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  paidStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.successBg,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  checkRow: {
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
