import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { FleetMap } from "@/components/FleetMap";
import { AppText } from "@/components/ui/AppText";
import { CarStatus as CarStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatDateShort, formatTime, relativeTime } from "@/domain/format";
import type { CarStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";
import { useTrackingPositions } from "@/hooks/useTracking";

type Filter = "semua" | CarStatus;

export default function PetaScreen() {
  const { business, businessCars, isOwner, effectivePlan, limits } = useApp();
  const { byPlate, source } = useTrackingPositions(businessCars);
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("semua");
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(
    null,
  );
  const [locating, setLocating] = useState(false);
  const now = new Date();

  const activeCars = useMemo(
    () =>
      businessCars
        .map((car) => {
          const live = byPlate[car.plate];
          if (!live) return car;
          return {
            ...car,
            location: {
              ...car.location,
              latitude: live.latitude,
              longitude: live.longitude,
              speedKph: live.speedKph,
              updatedAt: live.updatedAt,
              isOnline: live.online,
            },
          };
        })
        .filter((c) => c.status !== "arsip"),
    [businessCars, byPlate],
  );

  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      semua: activeCars.length,
      tersedia: 0,
      disewa: 0,
      servis: 0,
      arsip: 0,
    };
    for (const car of activeCars) base[car.status] += 1;
    return base;
  }, [activeCars]);

  const options: { value: Filter; label: string; count: number }[] = [
    { value: "semua", label: "Semua", count: counts.semua },
    { value: "disewa", label: "Disewa", count: counts.disewa },
    { value: "tersedia", label: "Tersedia", count: counts.tersedia },
    { value: "servis", label: "Servis", count: counts.servis },
  ];

  const visibleCars = activeCars.filter((c) => (filter === "semua" ? true : c.status === filter));

  const mapCars = visibleCars.map((car) => ({
    id: car.id,
    plate: car.plate,
    status: car.status,
    label: `${car.brand} ${car.model}`,
    latitude: car.location.latitude,
    longitude: car.location.longitude,
  }));

  const handleMyLocation = async () => {
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        toast.show("Izin lokasi diperlukan untuk menampilkan posisi Anda.", "error");
        return;
      }
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      });
      toast.show("Lokasi Anda ditampilkan di peta.", "info");
    } catch {
      toast.show("Lokasi tidak tersedia. Pastikan GPS/izin lokasi aktif.", "error");
    } finally {
      setLocating(false);
    }
  };

  return (
    <Screen>
      <AppHeader
        title="Peta Armada"
        subtitle={`${activeCars.length} mobil aktif · ${business?.name ?? "Bisnis Anda"}`}
        showBack={false}
        right={
          <Button
            label="Lokasi Saya"
            icon="locate-outline"
            variant="outline"
            size="sm"
            fullWidth={false}
            loading={locating}
            onPress={handleMyLocation}
          />
        }
      />

      {effectivePlan === "free" ? (
        <InfoBanner
          tone="warning"
          icon="lock-closed-outline"
          title="Peta lokasi terakhir (Paket Free)"
          message={
            isOwner
              ? "Live GPS, geofence, dan riwayat 30 hari tersedia di paket Pro. Posisi di bawah adalah data terakhir yang tercatat."
              : "Live GPS, geofence, dan riwayat tersedia di paket Pro. Hubungi pemilik untuk upgrade."
          }
          right={
            isOwner ? (
              <Pressable
                onPress={() => router.push("/langganan")}
                accessibilityRole="button"
                style={styles.upgradeChip}
              >
                <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                  Upgrade
                </AppText>
              </Pressable>
            ) : undefined
          }
        />
      ) : null}

      <ChipBar options={options} value={filter} onChange={setFilter} style={{ paddingRight: 4 }} />

      {activeCars.length === 0 ? (
        <Card>
          <EmptyState
            icon="map-outline"
            title="Belum ada armada di peta"
            description={
              isOwner
                ? "Tambahkan mobil beserta koordinat lokasinya untuk mulai memantau armada."
                : "Belum ada mobil aktif yang dapat ditampilkan."
            }
            actionLabel={isOwner ? "Tambah Mobil" : undefined}
            onAction={isOwner ? () => router.push("/kendaraan/tambah") : undefined}
          />
        </Card>
      ) : (
        <>
          <Card padded={false} style={{ padding: 10, gap: 10 }}>
            <FleetMap
              cars={mapCars}
              height={330}
              userLocation={userLocation}
              onPressCar={(id) => router.push(`/peta/${id}`)}
            />
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.info }]} />
                <AppText variant="tiny" color={colors.muted}>
                  Disewa
                </AppText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                <AppText variant="tiny" color={colors.muted}>
                  Tersedia
                </AppText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
                <AppText variant="tiny" color={colors.muted}>
                  Servis
                </AppText>
              </View>
              {userLocation ? (
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.info }]} />
                  <AppText variant="tiny" color={colors.muted}>
                    Lokasi Anda
                  </AppText>
                </View>
              ) : null}
              <AppText variant="tiny" color={colors.subtle} style={{ marginLeft: "auto" }}>
                {visibleCars.length} pin · Sumber: {source === "api" ? "Mock API" : "Simulasi lokal"}
              </AppText>
            </View>
          </Card>

          <View>
            <SectionTitle title="Daftar armada" />
            <View style={{ gap: 10 }}>
              {visibleCars.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="car-outline"
                    title="Tidak ada mobil di filter ini"
                    description="Pilih filter Semua untuk melihat seluruh armada."
                  />
                </Card>
              ) : (
                visibleCars.map((car) => (
                  <Card
                    key={car.id}
                    onPress={() => router.push(`/peta/${car.id}`)}
                    accessibilityLabel={`Lihat lokasi ${car.plate}`}
                    style={{ gap: 10 }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
                      <IconBox
                        name={car.status === "disewa" ? "car-sport" : "car-outline"}
                        size={42}
                        tone={
                          car.status === "disewa"
                            ? "info"
                            : car.status === "servis"
                              ? "warning"
                              : "success"
                        }
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="title" numberOfLines={1}>
                          {car.brand} {car.model}
                        </AppText>
                        <AppText variant="caption" color={colors.muted}>
                          {car.plate} · {car.transmission} · {car.color}
                        </AppText>
                      </View>
                      <CarStatusBadge status={car.status} size="sm" />
                    </View>
                    <View style={styles.locRow}>
                      <Ionicons
                        name={car.location.isOnline ? "navigate-outline" : "cloud-offline-outline"}
                        size={15}
                        color={car.location.isOnline ? colors.primaryDark : colors.muted}
                      />
                      <View style={{ flex: 1, gap: 1 }}>
                        <AppText variant="small" numberOfLines={1}>
                          {car.location.address}
                        </AppText>
                        <AppText variant="caption" color={colors.muted}>
                          {car.location.isOnline
                            ? `Online · ${car.location.speedKph} km/jam · ${formatTime(car.location.updatedAt)}`
                            : `Offline · terakhir ${formatDateShort(car.location.updatedAt)} ${formatTime(car.location.updatedAt)}`}
                          {" · "}
                          {relativeTime(car.location.updatedAt, now)}
                        </AppText>
                      </View>
                      <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
                    </View>
                    {effectivePlan !== "free" ? (
                      <View style={styles.geofenceRow}>
                        <Ionicons
                          name={
                            car.location.isOnline ? "shield-checkmark-outline" : "warning-outline"
                          }
                          size={14}
                          color={car.location.isOnline ? colors.success : colors.warning}
                        />
                        <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                          Geofence {car.location.geofence.name} ({car.location.geofence.radiusKm} km)
                          {car.location.isOnline
                            ? " · dalam jangkauan"
                            : ` · ${limits.liveTracking ? "perangkat tidak mengirim sinyal" : "butuh Pro"}`}
                        </AppText>
                      </View>
                    ) : null}
                  </Card>
                ))
              )}
            </View>
          </View>

          <InfoBanner
            tone="neutral"
            icon={"information-circle-outline"}
            title="Tentang data lokasi"
            message="Koordinat pada versi demo ini adalah data simulasi. Pelacakan nyata membutuhkan perangkat GPS (OBD-II/kabel + SIM) yang mengirim posisi ke server seperti Traccar."
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  upgradeChip: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: 4,
    paddingBottom: 2,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  geofenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 2,
  },
});
