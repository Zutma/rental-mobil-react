import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { SearchBar } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/theme";
import { formatPhone, formatRupiah } from "@/domain/format";
import type { Customer } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

type Filter = "semua" | "aktif" | "blacklist";

export default function PelangganListScreen() {
  const { business, businessCustomers, businessBookings } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; active: number; total: number }>();
    for (const booking of businessBookings) {
      if (booking.status === "batal") continue;
      const entry = map.get(booking.customerId) ?? { count: 0, active: 0, total: 0 };
      entry.count += 1;
      entry.total += booking.totalBill;
      if (["menunggu_bayar", "akan_datang", "sedang_berjalan"].includes(booking.status)) {
        entry.active += 1;
      }
      map.set(booking.customerId, entry);
    }
    return map;
  }, [businessBookings]);

  const blacklistCount = businessCustomers.filter((c) => c.isBlacklisted).length;
  const activeCount = businessCustomers.length - blacklistCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return businessCustomers
      .filter((c) => {
        if (filter === "aktif" && c.isBlacklisted) return false;
        if (filter === "blacklist" && !c.isBlacklisted) return false;
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.phone} ${c.email ?? ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (Boolean(a.isBlacklisted) !== Boolean(b.isBlacklisted)) {
          return a.isBlacklisted ? 1 : -1;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [businessCustomers, filter, query]);

  const options: { value: Filter; label: string; count: number }[] = [
    { value: "semua", label: "Semua", count: businessCustomers.length },
    { value: "aktif", label: "Aktif", count: activeCount },
    { value: "blacklist", label: "Blacklist", count: blacklistCount },
  ];

  const hasFilter = query.trim().length > 0 || filter !== "semua";

  return (
    <Screen
      footer={
        <Button
          label="Tambah Pelanggan"
          icon="person-add-outline"
          size="lg"
          onPress={() => router.push("/pelanggan/tambah")}
        />
      }
    >
      <AppHeader
        title="Pelanggan"
        subtitle={business?.name ?? "Database pelanggan"}
        right={
          <Button
            label="Tambah"
            icon="add"
            size="sm"
            fullWidth={false}
            onPress={() => router.push("/pelanggan/tambah")}
          />
        }
      />

      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <AppText variant="caption" color={colors.muted}>
            Total pelanggan
          </AppText>
          <AppText variant="h2">{businessCustomers.length}</AppText>
        </Card>
        <Card style={styles.summaryCard}>
          <AppText variant="caption" color={colors.muted}>
            Dalam blacklist
          </AppText>
          <AppText variant="h2" color={blacklistCount > 0 ? colors.danger : colors.text}>
            {blacklistCount}
          </AppText>
        </Card>
      </View>

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Cari nama, nomor HP, atau email"
      />

      <ChipBar options={options} value={filter} onChange={setFilter} style={{ paddingRight: 4 }} />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={filter === "blacklist" && !query ? "shield-checkmark-outline" : "people-outline"}
            title={
              hasFilter
                ? query
                  ? "Pelanggan tidak ditemukan"
                  : filter === "blacklist"
                    ? "Tidak ada pelanggan blacklist"
                    : "Belum ada pelanggan aktif"
                : "Belum ada pelanggan"
            }
            description={
              query
                ? "Coba kata kunci lain atau reset pencarian."
                : filter === "blacklist"
                  ? "Pelanggan yang bermasalah dapat ditandai blacklist dari halaman detailnya."
                  : "Tambahkan pelanggan pertama untuk mulai membuat booking."
            }
            actionLabel={hasFilter ? "Reset Filter" : "Tambah Pelanggan"}
            onAction={() => {
              if (hasFilter) {
                setQuery("");
                setFilter("semua");
              } else {
                router.push("/pelanggan/tambah");
              }
            }}
          />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {filtered.map((customer) => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              bookingCount={stats.get(customer.id)?.count ?? 0}
              activeCount={stats.get(customer.id)?.active ?? 0}
              totalSpend={stats.get(customer.id)?.total ?? 0}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function CustomerCard({
  customer,
  bookingCount,
  activeCount,
  totalSpend,
}: {
  customer: Customer;
  bookingCount: number;
  activeCount: number;
  totalSpend: number;
}) {
  return (
    <Card
      onPress={() => router.push(`/pelanggan/${customer.id}`)}
      accessibilityLabel={`Pelanggan ${customer.name}`}
      style={[styles.customerCard, customer.isBlacklisted ? { borderColor: "#F3C4C4" } : null]}
    >
      <Avatar name={customer.name} size={44} tone={customer.isBlacklisted ? "neutral" : "tint"} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.nameRow}>
          <AppText variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
            {customer.name}
          </AppText>
          {customer.isBlacklisted ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="logo-whatsapp" size={13} color={colors.muted} />
          <AppText variant="caption" color={colors.muted}>
            {formatPhone(customer.phone)}
          </AppText>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <AppText variant="tiny" color={colors.muted}>
              {bookingCount} booking
            </AppText>
          </View>
          {activeCount > 0 ? (
            <View style={[styles.statPill, { backgroundColor: colors.infoBg }]}>
              <AppText variant="tiny" weight="semibold" color={colors.info}>
                {activeCount} aktif
              </AppText>
            </View>
          ) : null}
          {totalSpend > 0 ? (
            <AppText variant="tiny" color={colors.subtle} numberOfLines={1} style={{ flex: 1 }}>
              {formatRupiah(totalSpend)}
            </AppText>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Card>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    gap: 4,
    padding: 13,
  },
  customerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statPill: {
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
});
