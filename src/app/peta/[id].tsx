import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { FleetMap } from "@/components/FleetMap";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { StatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { SectionTitle } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/theme";
import { formatDateShort, formatTime, relativeTime } from "@/domain/format";
import { trackingProvider, type TrackingHistoryPoint } from "@/services/tracking";
import { useApp } from "@/store/AppProvider";
import { useTrackingPositions } from "@/hooks/useTracking";

function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export default function PetaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { businessCars, isOwner, limits } = useApp();
  const { byPlate, source } = useTrackingPositions(businessCars);
  const [historyState, setHistoryState] = useState<{
    carId: string;
    points: TrackingHistoryPoint[];
    source: "local" | "api";
  } | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const now = useMemo(() => new Date(), []);

  const baseCar = businessCars.find((c) => c.id === id);

  const car =
    baseCar && byPlate[baseCar.plate]
      ? {
          ...baseCar,
          location: {
            ...baseCar.location,
            latitude: byPlate[baseCar.plate].latitude,
            longitude: byPlate[baseCar.plate].longitude,
            speedKph: byPlate[baseCar.plate].speedKph,
            updatedAt: byPlate[baseCar.plate].updatedAt,
            isOnline: byPlate[baseCar.plate].online,
          },
        }
      : baseCar;

  const canTrack = limits.liveTracking;
  const baseCarId = baseCar?.id;

  useEffect(() => {
    if (!baseCar || !canTrack) return;
    let active = true;
    const targetId = baseCar.id;
    trackingProvider
      .getHistory(baseCar, 30)
      .then((result) => {
        if (!active) return;
        setHistoryState({ carId: targetId, points: result.points, source: result.source });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // baseCar dibaca lewat id agar posisi live yang berubah tidak memicu fetch ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseCarId, canTrack]);

  if (!car) {
    return (
      <Screen>
        <AppHeader title="Detail Pelacakan" />
        <EmptyState
          icon="navigate-outline"
          title="Data mobil tidak ditemukan"
          description="Mobil mungkin sudah dihapus atau bukan milik bisnis ini."
          actionLabel="Kembali ke Peta"
          onAction={() => router.replace("/peta")}
        />
      </Screen>
    );
  }

  const trackHistory = canTrack && historyState?.carId === car.id ? historyState : null;
  const history = trackHistory?.points ?? [];
  const historySource = trackHistory?.source ?? "local";
  const loadingHistory = canTrack && !trackHistory;
  const geofenceDistance = distanceKm(car.location, {
    latitude: car.location.latitude,
    longitude: car.location.longitude,
  });
  const insideGeofence = geofenceDistance <= car.location.geofence.radiusKm;
  const trail = trackHistory
    ? trackHistory.points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }))
    : [];
  const recentHistory = [...history].reverse().slice(0, 7);

  return (
    <Screen>
      <AppHeader
        title="Detail Pelacakan"
        subtitle={`${car.brand} ${car.model} · ${car.plate}`}
        right={
          <Button
            label="Peta"
            icon="map-outline"
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={() => router.push("/peta")}
          />
        }
      />

      {car.status === "arsip" ? (
        <InfoBanner
          tone="warning"
          icon="archive-outline"
          message="Mobil ini sudah diarsipkan. Lokasi terakhir tetap ditampilkan, tetapi perangkat tidak lagi dipantau."
        />
      ) : null}

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
          <View style={styles.carIcon}>
            <Ionicons name="car-sport" size={24} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h3">
              {car.brand} {car.model}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {car.plate} · {car.color} · {car.year}
            </AppText>
          </View>
          <StatusPill
            label={car.location.isOnline ? "Online" : "Offline"}
            bg={car.location.isOnline ? colors.successBg : "#EEF0F2"}
            fg={car.location.isOnline ? colors.success : colors.muted}
          />
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metric}>
            <AppText variant="tiny" color={colors.muted}>
              Kecepatan
            </AppText>
            <AppText variant="title">{car.location.speedKph} km/j</AppText>
          </View>
          <View style={styles.metric}>
            <AppText variant="tiny" color={colors.muted}>
              Mesin
            </AppText>
            <AppText variant="title">{car.location.engineOn ? "Menyala" : "Mati"}</AppText>
          </View>
          <View style={styles.metric}>
            <AppText variant="tiny" color={colors.muted}>
              Sinyal GPS
            </AppText>
            <AppText variant="title" style={{ textTransform: "capitalize" }}>
              {car.location.signal}
            </AppText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={15} color={colors.muted} />
          <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
            Update {relativeTime(car.location.updatedAt, now)} ·{" "}
            {formatDateShort(car.location.updatedAt)} {formatTime(car.location.updatedAt)}
          </AppText>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={15} color={colors.muted} />
          <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
            {car.location.address} ({car.location.latitude.toFixed(5)},{" "}
            {car.location.longitude.toFixed(5)})
          </AppText>
        </View>
      </Card>

      <Card padded={false} style={{ padding: 10, gap: 10 }}>
        <FleetMap
          cars={[
            {
              id: car.id,
              plate: car.plate,
              status: car.status,
              label: `${car.brand} ${car.model}`,
              latitude: car.location.latitude,
              longitude: car.location.longitude,
            },
          ]}
          trail={trail}
          selectedCarId={car.id}
          height={300}
        />
        <View style={styles.mapFooter}>
          <AppText variant="caption" color={colors.muted}>
            Sumber posisi: {source === "api" ? "Mock Tracking API" : "Simulasi lokal"}
          </AppText>
          {canTrack && history.length > 0 ? (
            <AppText variant="caption" color={colors.primaryDark}>
              Jejak 30 hari ditampilkan
            </AppText>
          ) : null}
        </View>
      </Card>

      {!canTrack ? (
        <Card style={styles.lockedCard}>
          <View style={styles.lockIcon}>
            <Ionicons name="lock-closed" size={24} color={colors.primaryDark} />
          </View>
          <AppText variant="h3" align="center">
            Live GPS & riwayat 30 hari
          </AppText>
          <AppText variant="small" color={colors.muted} align="center">
            {isOwner
              ? "Paket Free hanya menampilkan lokasi terakhir. Upgrade ke Pro untuk melihat posisi live, peringatan geofence, dan riwayat perjalanan 30 hari."
              : "Paket bisnis Anda saat ini Free. Minta pemilik meng-upgrade ke Pro untuk membuka live GPS, geofence, dan riwayat 30 hari."}
          </AppText>
          <View style={{ gap: 7, marginTop: 4 }}>
            {["Posisi real-time saat mobil berjalan", "Geofence & peringatan keluar area", "Riwayat perjalanan 30 hari"].map(
              (item) => (
                <View key={item} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle-outline" size={17} color={colors.primaryDark} />
                  <AppText variant="small" style={{ flex: 1 }}>
                    {item}
                  </AppText>
                </View>
              ),
            )}
          </View>
          <Button
            label={isOwner ? "Upgrade ke Pro" : "Minta Akses Pro"}
            icon="rocket-outline"
            onPress={() => {
              if (isOwner) router.push("/langganan");
              else setPaywallOpen(true);
            }}
            style={{ marginTop: 4 }}
          />
        </Card>
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.primaryDark} />
              <AppText variant="h3">Geofence</AppText>
              <View style={{ flex: 1 }} />
              <StatusPill
                label={insideGeofence ? "Di dalam area" : "Di luar area"}
                bg={insideGeofence ? colors.successBg : colors.warningBg}
                fg={insideGeofence ? colors.success : colors.warning}
                size="sm"
              />
            </View>
            <AppText variant="small">
              {car.location.geofence.name} · radius {car.location.geofence.radiusKm} km
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {insideGeofence
                ? "Posisi terakhir mobil berada di dalam area operasional."
                : "Perangkat tidak mengirim posisi baru atau berada di luar area. Periksa koneksi GPS."}
            </AppText>
          </Card>

          <View>
            <SectionTitle title="Riwayat 30 hari" action={`${history.length} titik`} />
            <Card padded={false} style={{ paddingHorizontal: 14 }}>
              {loadingHistory ? (
                <View style={{ paddingVertical: 24, alignItems: "center", gap: 8 }}>
                  <ActivityIndicator color={colors.primary} />
                  <AppText variant="caption" color={colors.muted}>
                    Memuat riwayat perjalanan...
                  </AppText>
                </View>
              ) : recentHistory.length === 0 ? (
                <AppText variant="small" color={colors.muted} style={{ paddingVertical: 16 }}>
                  Belum ada titik riwayat untuk mobil ini.
                </AppText>
              ) : (
                recentHistory.map((point, index) => (
                  <View
                    key={`${point.recordedAt}-${index}`}
                    style={[
                      styles.historyRow,
                      index < recentHistory.length - 1
                        ? { borderBottomWidth: 1, borderBottomColor: colors.border }
                        : null,
                    ]}
                  >
                    <View style={styles.timelineDotWrap}>
                      <View
                        style={[
                          styles.timelineDot,
                          { backgroundColor: index === 0 ? colors.primary : colors.borderStrong },
                        ]}
                      />
                      {index < recentHistory.length - 1 ? <View style={styles.timelineLine} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="smallStrong">{point.address}</AppText>
                      <AppText variant="caption" color={colors.muted}>
                        {formatDateShort(point.recordedAt)} {formatTime(point.recordedAt)} ·{" "}
                        {point.speedKph} km/jam
                      </AppText>
                    </View>
                    <AppText variant="tiny" color={colors.subtle}>
                      {point.latitude.toFixed(3)}, {point.longitude.toFixed(3)}
                    </AppText>
                  </View>
                ))
              )}
            </Card>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 8, paddingHorizontal: 4 }}>
              Sumber riwayat: {historySource === "api" ? "Mock Tracking API" : "Simulasi lokal"}.
              Koordinat demo bukan pelacakan nyata.
            </AppText>
          </View>
        </>
      )}

      <InfoBanner
        tone="neutral"
        icon="information-circle-outline"
        title="Cara pelacakan nyata bekerja"
        message="Di produksi, perangkat GPS (OBD-II atau kabel + kartu SIM) mengirim koordinat ke server seperti Traccar. Aplikasi ini menyiapkan antarmuka TrackingProvider agar data nyata dapat disambungkan tanpa mengubah tampilan."
      />

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title="Live GPS & Riwayat 30 Hari"
        message="Fitur ini tersedia di paket RentalKu Pro."
        lockedFeature="Live GPS, geofence & riwayat 30 hari"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  carIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  metricRow: {
    flexDirection: "row",
    gap: 8,
  },
  metric: {
    flex: 1,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  mapFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 4,
  },
  lockedCard: {
    alignItems: "center",
    gap: 8,
  },
  lockIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 11,
  },
  timelineDotWrap: {
    width: 14,
    alignItems: "center",
    alignSelf: "stretch",
    paddingTop: 4,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 3,
  },
});
