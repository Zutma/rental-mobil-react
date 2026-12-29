import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { SearchBar } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { paymentStatusFor } from "@/domain/booking";
import { BOOKING_STATUS_LABEL } from "@/domain/labels";
import type { BookingStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";
import { bookingCar, bookingCustomer, sortBookings } from "@/features/bookings/helpers";

type Filter = "semua" | BookingStatus;

const FILTER_ORDER: BookingStatus[] = [
  "sedang_berjalan",
  "akan_datang",
  "menunggu_bayar",
  "selesai",
  "batal",
];

export default function BookingScreen() {
  const { business, businessBookings, businessCars, businessCustomers, businessPayments } = useApp();
  const params = useLocalSearchParams<{ status?: string }>();
  const [query, setQuery] = useState("");

  // Filter status disimpan di parameter URL agar bisa ditautkan dari Beranda
  // (mis. /booking?status=akan_datang) tanpa menyinkronkan state lewat effect.
  const filter: Filter =
    params.status && (FILTER_ORDER as string[]).includes(params.status)
      ? (params.status as Filter)
      : "semua";
  const setFilter = (next: Filter) => {
    router.setParams({ status: next === "semua" ? "" : next });
  };

  const sorted = useMemo(() => sortBookings(businessBookings), [businessBookings]);

  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      semua: businessBookings.length,
      menunggu_bayar: 0,
      akan_datang: 0,
      sedang_berjalan: 0,
      selesai: 0,
      batal: 0,
    };
    for (const b of businessBookings) base[b.status] += 1;
    return base;
  }, [businessBookings]);

  const options: { value: Filter; label: string; count: number }[] = [
    { value: "semua", label: "Semua", count: counts.semua },
    ...FILTER_ORDER.map((status) => ({
      value: status as Filter,
      label: BOOKING_STATUS_LABEL[status],
      count: counts[status],
    })),
  ];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((b) => {
      if (filter !== "semua" && b.status !== filter) return false;
      if (!q) return true;
      const car = bookingCar(businessCars, b.carId);
      const customer = bookingCustomer(businessCustomers, b.customerId);
      const haystack = [
        b.code,
        customer?.name ?? "",
        customer?.phone ?? "",
        car ? `${car.brand} ${car.model} ${car.plate}` : "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q) || b.code.toLowerCase().includes(q);
    });
  }, [businessCars, businessCustomers, filter, query, sorted]);

  const hasFilter = filter !== "semua" || query.trim().length > 0;

  return (
    <Screen>
      <AppHeader
        title="Booking"
        subtitle={business?.name ?? "Daftar penyewaan"}
        showBack={false}
        right={
          <Button
            label="Buat"
            icon="add"
            size="sm"
            fullWidth={false}
            onPress={() => router.push("/booking-baru")}
          />
        }
      />

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Cari kode booking, pelanggan, atau mobil"
      />

      <ChipBar options={options} value={filter} onChange={setFilter} style={{ paddingRight: 4 }} />

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon="calendar-outline"
            title={hasFilter ? "Booking tidak ditemukan" : "Belum ada booking"}
            description={
              hasFilter
                ? "Ubah filter status atau coba kata kunci lain."
                : "Buat booking pertama untuk mencatat jadwal sewa pelanggan."
            }
            actionLabel={hasFilter ? "Reset Filter" : "Buat Booking"}
            onAction={() => {
              if (hasFilter) {
                setFilter("semua");
                setQuery("");
              } else {
                router.push("/booking-baru");
              }
            }}
          />
        </Card>
      ) : (
        <View style={{ gap: 11 }}>
          {visible.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              car={bookingCar(businessCars, booking.carId)}
              customer={bookingCustomer(businessCustomers, booking.customerId)}
              paymentStatus={paymentStatusFor(booking, businessPayments)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
