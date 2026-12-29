import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { SearchBar } from "@/components/ui/Input";
import { AppRefreshControl } from "@/components/ui/Refresh";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/ui/SyncBanner";
import { colors } from "@/constants/theme";
import { formatPhone } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

type Filter = "semua" | "aktif" | "blacklist";

export default function PelangganScreen() {
  const { businessCustomers, businessBookings } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");

  const bookingCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of businessBookings) {
      map.set(b.customerId, (map.get(b.customerId) ?? 0) + 1);
    }
    return map;
  }, [businessBookings]);

  const blacklistCount = businessCustomers.filter((c) => c.isBlacklisted).length;

  const customers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return businessCustomers
      .filter((c) => {
        if (filter === "blacklist" && !c.isBlacklisted) return false;
        if (filter === "aktif" && c.isBlacklisted) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.address ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [businessCustomers, filter, query]);

  return (
    <Screen
      withTabBar
      contentStyle={{ gap: 14 }}
      refreshControl={<AppRefreshControl />}
    >
      <AppHeader
        title="Pelanggan"
        subtitle={`${businessCustomers.length} pelanggan tercatat`}
        showBack={false}
        right={
          <IconButton
            icon="add"
            tone="primary"
            onPress={() => router.push("/pelanggan/tambah")}
            accessibilityLabel="Tambah pelanggan"
          />
        }
      />

      <SyncBanner />

      <SearchBar value={query} onChangeText={setQuery} placeholder="Cari nama, nomor HP..." />

      <ChipBar
        options={[
          { value: "semua", label: "Semua", count: businessCustomers.length },
          {
            value: "aktif",
            label: "Aktif",
            count: businessCustomers.length - blacklistCount,
          },
          { value: "blacklist", label: "Blacklist", count: blacklistCount },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {customers.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title={query ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
          description={
            query
              ? "Coba kata kunci lain."
              : "Tambahkan pelanggan untuk mulai mencatat booking."
          }
          actionLabel={!query ? "Tambah Pelanggan" : undefined}
          onAction={!query ? () => router.push("/pelanggan/tambah") : undefined}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {customers.map((customer) => (
            <Card
              key={customer.id}
              onPress={() => router.push(`/pelanggan/${customer.id}`)}
              accessibilityLabel={`Pelanggan ${customer.name}`}
            >
              <View style={styles.row}>
                <Avatar name={customer.name} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.nameRow}>
                    <AppText variant="title" numberOfLines={1} style={{ flex: 1 }}>
                      {customer.name}
                    </AppText>
                    {customer.isBlacklisted ? (
                      <Badge label="Blacklist" tone="danger" size="sm" />
                    ) : null}
                  </View>
                  <AppText variant="caption" color={colors.muted}>
                    {formatPhone(customer.phone)} · {bookingCounts.get(customer.id) ?? 0} booking
                  </AppText>
                  {customer.address ? (
                    <AppText variant="caption" color={colors.subtle} numberOfLines={1}>
                      {customer.address}
                    </AppText>
                  ) : null}
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
