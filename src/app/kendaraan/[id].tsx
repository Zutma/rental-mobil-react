import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import {
  BookingStatus as BookingStatusBadge,
  CarStatus as CarStatusBadge,
  StatusPill,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { EmptyInline, EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, ListRow } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatDateRange, formatDateShort, formatRupiah, formatTime, relativeTime } from "@/domain/format";
import type { IconName } from "@/components/ui/Layout";
import { useApp } from "@/store/AppProvider";
import { bookingCustomer } from "@/features/bookings/helpers";

interface DocRow {
  label: string;
  date?: string;
}

function docTone(daysLeft: number) {
  if (daysLeft <= 0) return { bg: colors.dangerBg, fg: colors.danger, label: "Kedaluwarsa" };
  if (daysLeft <= 30) return { bg: colors.warningBg, fg: colors.warning, label: `${daysLeft} hari lagi` };
  return { bg: colors.successBg, fg: colors.success, label: "Aman" };
}

export default function KendaraanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessCars,
    businessBookings,
    businessCustomers,
    isOwner,
    effectivePlan,
    archiveCar,
    restoreCar,
    setCarStatus,
  } = useApp();
  const toast = useToast();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<number>(0);
  const now = new Date();

  const car = businessCars.find((c) => c.id === id);

  const history = useMemo(() => {
    if (!car) return [];
    return businessBookings
      .filter((b) => b.carId === car.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [businessBookings, car]);

  if (!car) {
    return (
      <Screen>
        <AppHeader title="Detail Mobil" />
        <EmptyState
          icon="car-outline"
          title="Mobil tidak ditemukan"
          description="Data mobil tidak tersedia atau bukan milik bisnis Anda."
          actionLabel="Kembali"
          onAction={() => router.replace("/mobil")}
        />
      </Screen>
    );
  }

  const realPhotos = (car.photos ?? []).filter((p) => !p.startsWith("sample://"));
  const displayCar =
    realPhotos.length > 0
      ? { ...car, photoUri: realPhotos[Math.min(selectedPhoto, realPhotos.length - 1)], photos: [realPhotos[Math.min(selectedPhoto, realPhotos.length - 1)]] }
      : car;

  const docs: DocRow[] = [
    { label: "STNK", date: car.documents.stnkExpiry },
    { label: "Pajak kendaraan", date: car.documents.taxExpiry },
    { label: "Asuransi", date: car.documents.insuranceExpiry },
  ];

  const activeBooking = businessBookings.find(
    (b) =>
      b.carId === car.id &&
      ["menunggu_bayar", "akan_datang", "sedang_berjalan"].includes(b.status),
  );

  const specs: { icon: IconName; label: string; value: string }[] = [
    { icon: "cog-outline", label: "Transmisi", value: car.transmission },
    { icon: "flash-outline", label: "Bahan bakar", value: car.fuel },
    { icon: "people-outline", label: "Kapasitas", value: `${car.seats} kursi` },
    { icon: "calendar-outline", label: "Tahun", value: String(car.year) },
    { icon: "color-palette-outline", label: "Warna", value: car.color },
    { icon: "car-outline", label: "Status", value: car.status === "disewa" ? "Sedang disewa" : car.status === "servis" ? "Dalam servis" : car.status === "arsip" ? "Diarsipkan" : "Siap disewakan" },
  ];

  const handleArchive = () => {
    setArchiveOpen(false);
    const result = archiveCar(car.id);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengarsipkan mobil.", "error");
      return;
    }
    toast.show("Mobil dipindahkan ke arsip.");
  };

  const handleRestore = () => {
    const result = restoreCar(car.id);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengaktifkan mobil.", "error");
      if (result.error?.includes("Free")) setPaywallOpen(true);
      return;
    }
    toast.show("Mobil aktif kembali sebagai Tersedia.");
  };

  const handleSetStatus = (status: "tersedia" | "servis") => {
    const result = setCarStatus(car.id, status);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengubah status mobil.", "error");
      return;
    }
    toast.show(status === "servis" ? "Mobil ditandai sedang servis." : "Mobil ditandai tersedia.");
  };

  const footer =
    car.status === "arsip" ? (
      isOwner ? (
        <Button label="Aktifkan Kembali" icon="refresh-outline" size="lg" onPress={handleRestore} />
      ) : undefined
    ) : car.status === "servis" ? (
      isOwner ? (
        <Button
          label="Tandai Tersedia"
          icon="checkmark-circle-outline"
          size="lg"
          onPress={() => handleSetStatus("tersedia")}
        />
      ) : undefined
    ) : (
      <Button
        label="Booking Mobil Ini"
        icon="calendar-outline"
        size="lg"
        onPress={() => router.push(`/booking-baru?carId=${car.id}`)}
      />
    );

  return (
    <Screen footer={footer}>
      <AppHeader
        title="Detail Mobil"
        subtitle={`${car.brand} ${car.model}`}
        right={
          isOwner && car.status !== "arsip" ? (
            <Button
              label="Edit"
              icon="create-outline"
              variant="outline"
              size="sm"
              fullWidth={false}
              onPress={() => router.push(`/kendaraan/edit/${car.id}`)}
            />
          ) : undefined
        }
      />

      {!isOwner ? (
        <InfoBanner
          tone="info"
          icon="eye-outline"
          message="Mode karyawan: data armada hanya dapat dilihat. Perubahan harga, dokumen, dan status dilakukan oleh pemilik."
        />
      ) : null}

      <Card padded={false} style={{ overflow: "hidden" }}>
        <CarPhoto
          car={displayCar}
          height={200}
          rounded={0}
          contentFit={displayCar.photoKey || realPhotos.length > 0 ? "cover" : "contain"}
        />
        {realPhotos.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ padding: 10, gap: 8 }}
          >
            {realPhotos.map((uri, index) => (
              <Pressable
                key={`${uri}-${index}`}
                onPress={() => setSelectedPhoto(index)}
                accessibilityRole="button"
                accessibilityLabel={`Lihat foto ${index + 1}`}
                style={[
                  styles.thumb,
                  index === selectedPhoto ? { borderColor: colors.primary } : null,
                ]}
              >
                <CarPhoto
                  car={{ ...car, photoUri: uri, photos: [uri] }}
                  height={52}
                  rounded={6}
                  style={{ width: 64 }}
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View style={{ padding: 16, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h2">
                {car.brand} {car.model}
              </AppText>
              <AppText variant="small" color={colors.muted}>
                {car.plate} · {car.year} · {car.color}
              </AppText>
            </View>
            <CarStatusBadge status={car.status} />
          </View>
          <View style={styles.priceRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.muted}>
                Harga sewa
              </AppText>
              <AppText variant="h3" color={colors.primaryDark}>
                {formatRupiah(car.pricePerDay)}
                <AppText variant="caption" color={colors.muted}>
                  {" "}
                  /hari
                </AppText>
              </AppText>
            </View>
            <View style={styles.priceDivider} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.muted}>
                Deposit jaminan
              </AppText>
              <AppText variant="h3">{formatRupiah(car.deposit)}</AppText>
            </View>
          </View>
          {car.notes ? (
            <View style={styles.notesBox}>
              <Ionicons name="document-text-outline" size={15} color={colors.muted} />
              <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                {car.notes}
              </AppText>
            </View>
          ) : null}
        </View>
      </Card>

      <View>
        <AppText variant="h3" style={{ marginBottom: 10 }}>
          Spesifikasi
        </AppText>
        <View style={styles.specGrid}>
          {specs.map((spec) => (
            <View key={spec.label} style={styles.specCard}>
              <IconBox name={spec.icon} size={32} iconSize={16} tone="neutral" />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="tiny" color={colors.muted}>
                  {spec.label}
                </AppText>
                <AppText variant="smallStrong" numberOfLines={1}>
                  {spec.value}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </View>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="document-text-outline" size={18} color={colors.primaryDark} />
          <AppText variant="h3">Dokumen & masa berlaku</AppText>
        </View>
        {docs.map((doc, index) => {
          const daysLeft = doc.date
            ? Math.ceil((new Date(doc.date).getTime() - now.getTime()) / 86400000)
            : null;
          const tone = daysLeft !== null ? docTone(daysLeft) : null;
          return (
            <View
              key={doc.label}
              style={[
                styles.docRow,
                index < docs.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null,
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="smallStrong">{doc.label}</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {doc.date ? `Berlaku s.d. ${formatDateShort(doc.date)}` : "Belum diisi"}
                </AppText>
              </View>
              {tone ? <StatusPill label={tone.label} bg={tone.bg} fg={tone.fg} size="sm" /> : null}
            </View>
          );
        })}
        {isOwner ? (
          <Button
            label="Perbarui Dokumen"
            variant="outline"
            size="sm"
            icon="create-outline"
            onPress={() => router.push(`/kendaraan/edit/${car.id}`)}
          />
        ) : null}
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="location-outline" size={18} color={colors.primaryDark} />
          <AppText variant="h3">
            {effectivePlan === "free" ? "Lokasi terakhir" : car.location.isOnline ? "Lokasi live" : "Lokasi terakhir"}
          </AppText>
          <View style={{ flex: 1 }} />
          <StatusPill
            label={car.location.isOnline ? "Online" : "Offline"}
            bg={car.location.isOnline ? colors.successBg : "#EEF0F2"}
            fg={car.location.isOnline ? colors.success : colors.muted}
            size="sm"
          />
        </View>
        <AppText variant="small">{car.location.address}</AppText>
        <AppText variant="caption" color={colors.muted}>
          {car.location.latitude.toFixed(5)}, {car.location.longitude.toFixed(5)} ·{" "}
          {relativeTime(car.location.updatedAt, now)} ({formatDateShort(car.location.updatedAt)}{" "}
          {formatTime(car.location.updatedAt)})
        </AppText>
        {effectivePlan !== "free" ? (
          <View style={styles.liveGrid}>
            <View style={styles.liveItem}>
              <AppText variant="tiny" color={colors.muted}>
                Kecepatan
              </AppText>
              <AppText variant="smallStrong">{car.location.speedKph} km/jam</AppText>
            </View>
            <View style={styles.liveItem}>
              <AppText variant="tiny" color={colors.muted}>
                Mesin
              </AppText>
              <AppText variant="smallStrong">{car.location.engineOn ? "Menyala" : "Mati"}</AppText>
            </View>
            <View style={styles.liveItem}>
              <AppText variant="tiny" color={colors.muted}>
                Sinyal
              </AppText>
              <AppText variant="smallStrong" style={{ textTransform: "capitalize" }}>
                {car.location.signal}
              </AppText>
            </View>
            <View style={styles.liveItem}>
              <AppText variant="tiny" color={colors.muted}>
                Geofence
              </AppText>
              <AppText variant="smallStrong" numberOfLines={1}>
                {car.location.geofence.name}
              </AppText>
            </View>
          </View>
        ) : (
          <AppText variant="caption" color={colors.muted}>
            Live GPS, geofence, dan riwayat 30 hari tersedia di paket Pro.
          </AppText>
        )}
        <Button
          label="Lihat di Peta"
          variant="outline"
          size="sm"
          icon="map-outline"
          onPress={() => router.push(`/peta/${car.id}`)}
        />
      </Card>

      {isOwner && car.status !== "arsip" ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Kelola status</AppText>
          {car.status === "disewa" ? (
            <AppText variant="caption" color={colors.muted}>
              Status Disewa mengikuti booking yang sedang berjalan dan otomatis kembali Tersedia
              setelah check-in.
            </AppText>
          ) : (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button
                label={car.status === "servis" ? "Selesai Servis" : "Tandai Servis"}
                variant="outline"
                size="sm"
                icon={car.status === "servis" ? "checkmark-outline" : "construct-outline"}
                style={{ flex: 1 }}
                onPress={() => handleSetStatus(car.status === "servis" ? "tersedia" : "servis")}
              />
              <Button
                label="Arsipkan"
                variant="outline"
                size="sm"
                icon="archive-outline"
                style={{ flex: 1 }}
                onPress={() => setArchiveOpen(true)}
              />
            </View>
          )}
          <AppText variant="caption" color={colors.muted}>
            Mobil yang sedang memiliki booking aktif tidak dapat diarsipkan sebelum booking selesai
            atau dibatalkan.
          </AppText>
        </Card>
      ) : null}

      <View>
        <AppText variant="h3" style={{ marginBottom: 10 }}>
          Riwayat booking
        </AppText>
        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          {history.length === 0 ? (
            <EmptyInline text="Belum ada riwayat booking untuk mobil ini." />
          ) : (
            history.slice(0, 6).map((booking, index) => {
              const customer = bookingCustomer(businessCustomers, booking.customerId);
              return (
                <ListRow
                  key={booking.id}
                  last={index === Math.min(history.length, 6) - 1}
                  icon={<IconBox name="calendar-outline" size={38} iconSize={18} />}
                  title={`${booking.code} · ${customer?.name ?? "Pelanggan"}`}
                  subtitle={`${formatDateRange(booking.startAt, booking.endAt)} · ${formatRupiah(booking.totalBill)}`}
                  right={<BookingStatusBadge status={booking.status} size="sm" />}
                  onPress={() => router.push(`/booking-detail/${booking.id}`)}
                />
              );
            })
          )}
        </Card>
      </View>

      {activeBooking && car.status !== "disewa" ? (
        <InfoBanner
          tone="info"
          icon="calendar-outline"
          title={`Ada booking aktif ${activeBooking.code}`}
          message="Selesaikan atau batalkan booking sebelum mengarsipkan mobil."
          right={
            <Pressable
              onPress={() => router.push(`/booking-detail/${activeBooking.id}`)}
              accessibilityRole="button"
              hitSlop={6}
            >
              <AppText variant="smallStrong" color={colors.info}>
                Lihat
              </AppText>
            </Pressable>
          }
        />
      ) : null}

      <ConfirmDialog
        visible={archiveOpen}
        title="Arsipkan mobil ini?"
        message={`${car.brand} ${car.model} (${car.plate}) tidak akan muncul di pilihan booking baru dan tidak dihitung dalam kuota mobil aktif. Anda dapat mengaktifkannya kembali kapan saja.`}
        confirmLabel="Ya, Arsipkan"
        tone="danger"
        icon="archive-outline"
        onCancel={() => setArchiveOpen(false)}
        onConfirm={handleArchive}
      />

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title="Kuota Mobil Free Sudah Penuh"
        message="Aktifkan kembali mobil ini membutuhkan slot kuota. Upgrade ke Pro untuk mobil tanpa batas."
        lockedFeature="Mobil tanpa batas"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  thumb: {
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "transparent",
    overflow: "hidden",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
  },
  priceDivider: {
    width: 1,
    height: 34,
    backgroundColor: colors.borderStrong,
  },
  notesBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  specGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "space-between",
  },
  specCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 10,
  },
  liveGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  liveItem: {
    width: "48%",
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.sm + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
});
