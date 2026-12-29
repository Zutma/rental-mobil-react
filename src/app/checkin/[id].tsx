import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { NumericField, Stepper } from "@/components/ui/NumberField";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import { formatDateRange, formatRupiah } from "@/domain/format";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { useApp } from "@/store/AppProvider";

export default function CheckinScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
    checkinBooking,
  } = useApp();
  const toast = useToast();

  const [odometer, setOdometer] = useState(0);
  const [fuelPercent, setFuelPercent] = useState(100);
  const [extraFee, setExtraFee] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const booking = businessBookings.find((b) => b.id === id);

  if (!booking || booking.status !== "sedang_berjalan") {
    return (
      <Screen>
        <AppHeader title="Check-in Mobil" />
        <EmptyState
          icon="log-in-outline"
          title="Check-in tidak tersedia"
          description="Hanya booking berstatus Sedang Berjalan yang dapat di-check-in."
          actionLabel="Kembali"
          onAction={() =>
            router.replace(booking ? `/booking-detail/${booking.id}` : "/booking")
          }
        />
      </Screen>
    );
  }

  const car = bookingCar(businessCars, booking.carId);
  const customer = bookingCustomer(businessCustomers, booking.customerId);
  const totals = bookingTotals(booking, businessPayments);
  const remainingAfter = Math.max(0, totals.billDue + extraFee - totals.billPaid);

  const submit = async () => {
    if (saving) return;
    setError("");
    if (extraFee < 0) {
      setError("Biaya tambahan tidak boleh negatif.");
      return;
    }
    setSaving(true);
    const result = await checkinBooking(booking.id, {
      odometer: odometer > 0 ? odometer : undefined,
      fuelPercent,
      notes: notes.trim() || undefined,
      extraFee,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Gagal melakukan check-in.");
      toast.show(result.error ?? "Gagal melakukan check-in.", "error");
      return;
    }
    toast.show(
      remainingAfter > 0
        ? `Check-in selesai. Sisa tagihan ${formatRupiah(remainingAfter)}.`
        : "Check-in selesai. Booking lunas.",
    );
    router.replace(`/booking-detail/${booking.id}`);
  };

  return (
    <Screen
      footer={
        <Button
          label="Konfirmasi Check-in"
          size="lg"
          icon="log-in-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader
        title="Check-in Mobil"
        subtitle={`${booking.code} · ${car ? `${car.brand} ${car.model}` : "Mobil"}`}
      />

      <Card style={{ gap: 6 }}>
        <AppText variant="title">
          {car ? `${car.brand} ${car.model}` : "Mobil"}
        </AppText>
        <AppText variant="small" color={colors.muted}>
          {car?.plate ?? "-"} · {customer?.name ?? "Pelanggan"}
        </AppText>
        <AppText variant="small" color={colors.muted}>
          {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari
        </AppText>
      </Card>

      <Card style={{ gap: 14 }}>
        <AppText variant="h3">Kondisi Saat Kembali</AppText>
        <NumericField
          label="Odometer (km, opsional)"
          value={odometer}
          onChange={setOdometer}
          placeholder={
            booking.checkout?.odometer
              ? `Minimal ${booking.checkout.odometer}`
              : "Contoh: 43200"
          }
          suffix="km"
        />
        <View style={styles.fuelRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Bensin</AppText>
            <AppText variant="caption" color={colors.muted}>
              Perkiraan level bensin saat mobil dikembalikan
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
        <NumericField
          label="Biaya tambahan (opsional)"
          value={extraFee}
          onChange={(value) => {
            setExtraFee(value);
            setError("");
          }}
          placeholder="0"
          suffix="Rp"
        />
        <AppText variant="caption" color={colors.muted}>
          Isi manual jika ada biaya tambahan, misalnya BBM kurang, denda, atau kebersihan.
        </AppText>
        <Input
          label="Catatan (opsional)"
          placeholder="Contoh: BBM kurang 1 strip"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Ringkasan Tagihan</AppText>
        <View style={styles.summaryRow}>
          <AppText variant="small" color={colors.muted}>
            Sudah dibayar
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(totals.billPaid)}</AppText>
        </View>
        <View style={styles.summaryRow}>
          <AppText variant="small" color={colors.muted}>
            Total tagihan
          </AppText>
          <AppText variant="bodyStrong">
            {formatRupiah(totals.billDue + extraFee)}
          </AppText>
        </View>
        <View style={styles.totalRow}>
          <AppText variant="title">Sisa setelah check-in</AppText>
          <AppText variant="h3" color={remainingAfter > 0 ? colors.primaryDark : colors.success}>
            {formatRupiah(remainingAfter)}
          </AppText>
        </View>
      </Card>

      {error ? <InfoBanner tone="danger" title="Check-in gagal" message={error} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fuelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
});
