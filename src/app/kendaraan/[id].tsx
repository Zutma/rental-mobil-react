import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { AppText } from "@/components/ui/AppText";
import { CarStatus } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatDateShort, formatRupiah } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

export default function KendaraanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessCars,
    businessBookings,
    isOwner,
    archiveCar,
    restoreCar,
    setCarStatus,
  } = useApp();
  const toast = useToast();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [busy, setBusy] = useState<"service" | "archive" | "restore" | null>(null);

  const car = businessCars.find((c) => c.id === id);

  if (!car) {
    return (
      <Screen>
        <AppHeader title="Detail Mobil" />
        <EmptyState
          icon="car-outline"
          title="Mobil tidak ditemukan"
          description="Data mobil mungkin sudah dihapus atau bukan milik bisnis ini."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const activeBooking = businessBookings.find(
    (b) =>
      b.carId === car.id &&
      (b.status === "akan_datang" || b.status === "sedang_berjalan"),
  );

  const toggleService = async () => {
    if (busy) return;
    setBusy("service");
    const next = car.status === "servis" ? "tersedia" : "servis";
    const result = await setCarStatus(car.id, next);
    setBusy(null);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengubah status mobil.", "error");
      return;
    }
    toast.show(next === "servis" ? "Mobil ditandai sedang servis." : "Mobil tersedia kembali.");
  };

  const confirmArchive = async () => {
    if (busy) return;
    setArchiveOpen(false);
    setBusy("archive");
    const result = await archiveCar(car.id);
    setBusy(null);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengarsipkan mobil.", "error");
      return;
    }
    toast.show("Mobil diarsipkan.");
  };

  const restore = async () => {
    if (busy) return;
    setBusy("restore");
    const result = await restoreCar(car.id);
    setBusy(null);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengaktifkan mobil.", "error");
      return;
    }
    toast.show("Mobil aktif kembali.");
  };

  return (
    <Screen>
      <AppHeader
        title={`${car.brand} ${car.model}`}
        subtitle={car.plate}
      />

      <Card padded={false} style={{ overflow: "hidden" }}>
        <CarPhoto car={car} height={190} rounded={0} />
        <View style={{ padding: 16, gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h2">
                {car.brand} {car.model}
              </AppText>
              <AppText variant="small" color={colors.muted}>
                {car.plate}
              </AppText>
            </View>
            <CarStatus status={car.status} />
          </View>

          <View style={styles.priceBox}>
            <AppText variant="caption" color={colors.muted}>
              Tarif sewa
            </AppText>
            <AppText variant="h2" color={colors.primaryDark}>
              {formatRupiah(car.pricePerDay)}
              <AppText variant="small" color={colors.muted}>
                {" "}
                /hari
              </AppText>
            </AppText>
          </View>

          <AppText variant="caption" color={colors.subtle}>
            Ditambahkan {formatDateShort(car.createdAt)}
          </AppText>
        </View>
      </Card>

      {activeBooking ? (
        <Card style={{ gap: 6 }}>
          <AppText variant="label" color={colors.muted}>
            Booking aktif
          </AppText>
          <AppText variant="title">{activeBooking.code}</AppText>
          <AppText variant="caption" color={colors.muted}>
            {activeBooking.status === "sedang_berjalan"
              ? "Mobil sedang disewa."
              : "Sudah ada booking akan datang."}
          </AppText>
          <Button
            label="Lihat Booking"
            variant="secondary"
            size="sm"
            icon="calendar-outline"
            onPress={() => router.push(`/booking-detail/${activeBooking.id}`)}
          />
        </Card>
      ) : null}

      {isOwner ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Kelola Mobil</AppText>
          <Button
            label="Edit Mobil"
            variant="outline"
            icon="create-outline"
            onPress={() => router.push(`/kendaraan/edit/${car.id}`)}
          />
          {car.status === "tersedia" || car.status === "servis" ? (
            <Button
              label={car.status === "servis" ? "Tandai Tersedia" : "Tandai Sedang Servis"}
              variant="secondary"
              icon={car.status === "servis" ? "checkmark-circle-outline" : "construct-outline"}
              loading={busy === "service"}
              onPress={() => void toggleService()}
            />
          ) : null}
          {car.status === "arsip" ? (
            <Button
              label="Aktifkan Kembali"
              variant="secondary"
              icon="refresh-outline"
              loading={busy === "restore"}
              onPress={() => void restore()}
            />
          ) : (
            <Button
              label="Arsipkan Mobil"
              variant="outline"
              icon="archive-outline"
              onPress={() => setArchiveOpen(true)}
            />
          )}
          <AppText variant="caption" color={colors.muted}>
            Mobil yang diarsipkan tidak dapat dipilih untuk booking baru dan tidak dihitung
            dalam kuota mobil aktif.
          </AppText>
        </Card>
      ) : null}

      <ConfirmDialog
        visible={archiveOpen}
        title="Arsipkan mobil ini?"
        message={`${car.brand} ${car.model} (${car.plate}) tidak akan muncul sebagai pilihan booking baru.`}
        confirmLabel="Ya, Arsipkan"
        tone="danger"
        icon="archive-outline"
        onConfirm={() => void confirmArchive()}
        onCancel={() => setArchiveOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  priceBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
    gap: 2,
  },
});
