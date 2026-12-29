import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { CarStatusBadge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { AppRefreshControl } from "@/components/ui/Refresh";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/ui/SyncBanner";
import { colors } from "@/constants/theme";
import { formatRupiah } from "@/domain/format";
import { countActiveCars, getPlanLimits } from "@/domain/plan";
import type { CarStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

type Filter = "semua" | CarStatus;

const FILTER_ORDER: CarStatus[] = ["tersedia", "disewa", "servis", "arsip"];

const FILTER_LABEL: Record<CarStatus, string> = {
  tersedia: "Tersedia",
  disewa: "Disewa",
  servis: "Servis",
  arsip: "Arsip",
};

export default function MobilScreen() {
  const { business, businessCars, isOwner } = useApp();
  const [filter, setFilter] = useState<Filter>("semua");
  const [paywallOpen, setPaywallOpen] = useState(false);

  const counts = useMemo(() => {
    const map: Record<string, number> = { semua: businessCars.length };
    for (const status of FILTER_ORDER) {
      map[status] = businessCars.filter((c) => c.status === status).length;
    }
    return map;
  }, [businessCars]);

  const cars = useMemo(() => {
    const filtered =
      filter === "semua" ? businessCars : businessCars.filter((c) => c.status === filter);
    return [...filtered].sort((a, b) => a.plate.localeCompare(b.plate));
  }, [businessCars, filter]);

  const limits = getPlanLimits(business?.plan ?? "free");
  const activeCars = countActiveCars(businessCars);
  const quotaReached = activeCars >= limits.maxCars;

  const addCar = () => {
    if (quotaReached) {
      setPaywallOpen(true);
      return;
    }
    router.push("/kendaraan/tambah");
  };

  const chipOptions: { value: Filter; label: string; count: number }[] = [
    { value: "semua", label: "Semua", count: counts.semua ?? 0 },
    ...FILTER_ORDER.map((status) => ({
      value: status as Filter,
      label: FILTER_LABEL[status],
      count: counts[status] ?? 0,
    })),
  ];

  return (
    <Screen
      withTabBar
      contentStyle={{ gap: 14 }}
      refreshControl={<AppRefreshControl />}
    >
      <AppHeader
        title="Mobil"
        subtitle={
          limits.maxCars === Infinity
            ? `${activeCars} mobil aktif · Paket Pro`
            : `${activeCars} dari ${limits.maxCars} mobil aktif · Paket Free`
        }
        showBack={false}
        right={
          isOwner ? (
            <IconButton
              icon="add"
              tone="primary"
              onPress={addCar}
              accessibilityLabel="Tambah mobil"
            />
          ) : undefined
        }
      />

      <SyncBanner />

      <ChipBar options={chipOptions} value={filter} onChange={setFilter} />

      {cars.length === 0 ? (
        <EmptyState
          icon="car-sport-outline"
          title={filter === "semua" ? "Belum ada mobil" : "Tidak ada mobil di filter ini"}
          description={
            filter === "semua"
              ? "Tambahkan mobil agar bisa dipilih saat membuat booking."
              : "Coba pilih filter lain."
          }
          actionLabel={filter === "semua" && isOwner ? "Tambah Mobil" : undefined}
          onAction={filter === "semua" && isOwner ? addCar : undefined}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {cars.map((car) => (
            <Card
              key={car.id}
              padded={false}
              onPress={() => router.push(`/kendaraan/${car.id}`)}
              accessibilityLabel={`${car.brand} ${car.model} ${car.plate}`}
            >
              <View style={styles.row}>
                <CarPhoto
                  car={car}
                  height={78}
                  rounded={0}
                  style={{ width: 96 }}
                />
                <View style={styles.info}>
                  <View style={styles.titleRow}>
                    <AppText variant="title" numberOfLines={1} style={{ flex: 1 }}>
                      {car.brand} {car.model}
                    </AppText>
                    <CarStatusBadge status={car.status} size="sm" />
                  </View>
                  <AppText variant="caption" color={colors.muted}>
                    {car.plate}
                  </AppText>
                  <AppText variant="smallStrong" color={colors.primaryDark}>
                    {formatRupiah(car.pricePerDay)}/hari
                  </AppText>
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}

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
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  info: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
