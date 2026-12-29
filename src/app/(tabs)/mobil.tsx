import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { CarStatus as CarStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { SearchBar } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/theme";
import { formatRupiah, relativeTime } from "@/domain/format";
import { CAR_STATUS_LABEL } from "@/domain/labels";
import { countActiveCars } from "@/domain/plan";
import type { Car, CarStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

type Filter = "semua" | CarStatus;

const STATUS_ORDER: Record<CarStatus, number> = {
  disewa: 0,
  tersedia: 1,
  servis: 2,
  arsip: 3,
};

export default function MobilScreen() {
  const { business, isOwner, businessCars, effectivePlan, limits } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const now = new Date();

  const activeCount = countActiveCars(businessCars);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return businessCars
      .filter((car) => (filter === "semua" ? true : car.status === filter))
      .filter((car) => {
        if (!q) return true;
        return `${car.brand} ${car.model} ${car.plate} ${car.color}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const rank = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        if (rank !== 0) return rank;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [businessCars, filter, query]);

  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      semua: businessCars.length,
      tersedia: 0,
      disewa: 0,
      servis: 0,
      arsip: 0,
    };
    for (const car of businessCars) base[car.status] += 1;
    return base;
  }, [businessCars]);

  const options: { value: Filter; label: string; count: number }[] = [
    { value: "semua", label: "Semua", count: counts.semua },
    { value: "tersedia", label: CAR_STATUS_LABEL.tersedia, count: counts.tersedia },
    { value: "disewa", label: CAR_STATUS_LABEL.disewa, count: counts.disewa },
    { value: "servis", label: CAR_STATUS_LABEL.servis, count: counts.servis },
    { value: "arsip", label: CAR_STATUS_LABEL.arsip, count: counts.arsip },
  ];

  const handleAdd = () => {
    if (activeCount >= limits.maxCars) {
      setPaywallOpen(true);
      return;
    }
    router.push("/kendaraan/tambah");
  };

  const quotaLabel =
    effectivePlan === "free"
      ? `${activeCount}/${limits.maxCars} mobil aktif`
      : `${activeCount} mobil aktif · ${effectivePlan === "trial" ? "Pro Trial" : "Pro"}`;

  const quotaTone =
    effectivePlan === "free" && activeCount >= limits.maxCars
      ? "warning"
      : effectivePlan === "free"
        ? "neutral"
        : "primary";

  return (
    <Screen
      footer={
        isOwner ? (
          <Button
            label={activeCount >= limits.maxCars ? "Kuota Penuh · Upgrade ke Pro" : "Tambah Mobil"}
            icon={activeCount >= limits.maxCars ? "rocket-outline" : "add"}
            size="lg"
            onPress={handleAdd}
          />
        ) : undefined
      }
    >
      <AppHeader
        title="Mobil"
        subtitle={business?.name ?? "Armada rental"}
        showBack={false}
        right={
          isOwner ? (
            <Button
              label="Tambah"
              icon="add"
              size="sm"
              fullWidth={false}
              onPress={handleAdd}
            />
          ) : undefined
        }
      />

      {!isOwner ? (
        <InfoBanner
          tone="info"
          icon="eye-outline"
          message="Mode karyawan: Anda dapat melihat data armada dan membuat booking, tetapi tidak dapat menambah atau mengubah mobil."
        />
      ) : null}

      <Card
        style={[
          styles.quotaCard,
          quotaTone === "warning" ? { backgroundColor: "#FFF8E7", borderColor: "#FCE6B0" } : null,
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={[
              styles.quotaIcon,
              {
                backgroundColor:
                  quotaTone === "primary"
                    ? colors.tint
                    : quotaTone === "warning"
                      ? colors.warningBg
                      : colors.surfaceWarm,
              },
            ]}
          >
            <Ionicons
              name={effectivePlan === "free" ? "car-outline" : "rocket-outline"}
              size={19}
              color={
                quotaTone === "primary"
                  ? colors.primaryDark
                  : quotaTone === "warning"
                    ? colors.warning
                    : colors.muted
              }
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="smallStrong">Kuota armada · {quotaLabel}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {effectivePlan === "free"
                ? "Paket Free maksimal 5 mobil aktif. Mobil arsip tidak dihitung."
                : effectivePlan === "trial"
                  ? "Masa trial: mobil tanpa batas hingga trial berakhir."
                  : "Paket Pro: tambahkan mobil sebanyak yang Anda butuhkan."}
            </AppText>
          </View>
          {isOwner && effectivePlan === "free" ? (
            <Button
              label="Upgrade"
              size="sm"
              fullWidth={false}
              onPress={() => router.push("/langganan")}
            />
          ) : null}
        </View>
        {effectivePlan === "free" ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.round((activeCount / limits.maxCars) * 100))}%`,
                  backgroundColor:
                    activeCount >= limits.maxCars ? colors.warning : colors.primary,
                },
              ]}
            />
          </View>
        ) : null}
      </Card>

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Cari merek, model, atau nomor pelat"
      />

      <ChipBar options={options} value={filter} onChange={setFilter} style={{ paddingRight: 4 }} />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon="car-outline"
            title={query ? "Mobil tidak ditemukan" : "Belum ada mobil di kategori ini"}
            description={
              query
                ? "Coba kata kunci lain atau reset pencarian."
                : isOwner
                  ? "Tambahkan mobil pertama Anda untuk mulai mencatat booking."
                  : "Belum ada data armada yang bisa ditampilkan."
            }
            actionLabel={query || filter !== "semua" ? "Reset Filter" : isOwner ? "Tambah Mobil" : undefined}
            onAction={() => {
              if (query || filter !== "semua") {
                setQuery("");
                setFilter("semua");
              } else if (isOwner) {
                handleAdd();
              }
            }}
          />
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {filtered.map((car) => (
            <CarListCard key={car.id} car={car} now={now} />
          ))}
        </View>
      )}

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

function CarListCard({ car, now }: { car: Car; now: Date }) {
  return (
    <Card
      onPress={() => router.push(`/kendaraan/${car.id}`)}
      accessibilityLabel={`${car.brand} ${car.model}, ${car.plate}`}
      style={[styles.carCard, car.status === "arsip" ? { opacity: 0.72 } : null]}
    >
      <CarPhoto
        car={car}
        height={100}
        rounded={radius.md}
        style={{ width: 112 }}
        contentFit={car.photoKey ? "cover" : "contain"}
      />
      <View style={styles.carInfo}>
        <View style={styles.carTopRow}>
          <AppText variant="title" numberOfLines={1} style={{ flex: 1 }}>
            {car.brand} {car.model}
          </AppText>
          <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
        </View>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {car.plate} · {car.year} · {car.color}
        </AppText>
        <View style={styles.specRow}>
          <Ionicons name="cog-outline" size={13} color={colors.muted} />
          <AppText variant="tiny" color={colors.muted}>
            {car.transmission} · {car.seats} kursi
          </AppText>
        </View>
        <View style={styles.carBottomRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" color={colors.primaryDark} numberOfLines={1}>
              {formatRupiah(car.pricePerDay)}
              <AppText variant="tiny" color={colors.muted}>
                {" "}
                /hari
              </AppText>
            </AppText>
          </View>
          <CarStatusBadge status={car.status} size="sm" />
        </View>
        <View style={styles.locRow}>
          <Ionicons
            name={car.location.isOnline ? "location-outline" : "cloud-offline-outline"}
            size={12}
            color={colors.subtle}
          />
          <AppText variant="tiny" color={colors.subtle} numberOfLines={1} style={{ flex: 1 }}>
            {car.location.address.split(",")[0]} · {relativeTime(car.location.updatedAt, now)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  quotaCard: {
    gap: 10,
    padding: 13,
  },
  quotaIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  carCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    alignItems: "center",
  },
  carInfo: {
    flex: 1,
    gap: 3,
  },
  carTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  specRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  carBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
});
