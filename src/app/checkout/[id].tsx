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
import { formatDateRange, formatRupiah } from "@/domain/format";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { useApp } from "@/store/AppProvider";

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessBookings,
    businessCars,
    businessCustomers,
    checkoutBooking,
  } = useApp();
  const toast = useToast();

  const [odometer, setOdometer] = useState(0);
  const [fuelPercent, setFuelPercent] = useState(100);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const booking = businessBookings.find((b) => b.id === id);

  if (!booking || booking.status !== "akan_datang") {
    return (
      <Screen>
        <AppHeader title="Check-out Mobil" />
        <EmptyState
          icon="log-out-outline"
          title="Check-out tidak tersedia"
          description="Hanya booking berstatus Akan Datang yang dapat di-check-out."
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

  const submit = async () => {
    if (saving) return;
    setError("");
    setSaving(true);
    const result = await checkoutBooking(booking.id, {
      odometer: odometer > 0 ? odometer : undefined,
      fuelPercent,
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Gagal melakukan check-out.");
      toast.show(result.error ?? "Gagal melakukan check-out.", "error");
      return;
    }
    toast.show("Mobil berhasil di-check-out.");
    router.replace(`/booking-detail/${booking.id}`);
  };

  return (
    <Screen
      footer={
        <Button
          label="Konfirmasi Check-out"
          size="lg"
          icon="log-out-outline"
          loading={saving}
          onPress={() => void submit()}
        />
      }
    >
      <AppHeader
        title="Check-out Mobil"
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
          {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari ·{" "}
          {formatRupiah(booking.totalBill)}
        </AppText>
      </Card>

      <Card style={{ gap: 14 }}>
        <AppText variant="h3">Kondisi Saat Serah Terima</AppText>
        <NumericField
          label="Odometer (km, opsional)"
          value={odometer}
          onChange={setOdometer}
          placeholder="Contoh: 42350"
          suffix="km"
        />
        <View style={styles.fuelRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Bensin</AppText>
            <AppText variant="caption" color={colors.muted}>
              Perkiraan level bensin saat mobil diserahkan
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
        <Input
          label="Catatan (opsional)"
          placeholder="Contoh: ada baret di bumper belakang"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </Card>

      {error ? <InfoBanner tone="danger" title="Check-out gagal" message={error} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fuelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
