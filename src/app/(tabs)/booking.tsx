import { router } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { IconButton } from "@/components/ui/Button";
import { AppRefreshControl } from "@/components/ui/Refresh";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/ui/SyncBanner";
import { paymentStatusFor } from "@/domain/booking";
import type { BookingStatus } from "@/domain/types";
import { useApp } from "@/store/AppProvider";
import {
  bookingCar,
  bookingCustomer,
  sortBookings,
} from "@/features/bookings/helpers";

type Filter = "semua" | BookingStatus;

const FILTER_ORDER: BookingStatus[] = [
  "sedang_berjalan",
  "akan_datang",
  "selesai",
  "batal",
];

const FILTER_LABEL: Record<BookingStatus, string> = {
  sedang_berjalan: "Berjalan",
  akan_datang: "Akan Datang",
  selesai: "Selesai",
  batal: "Batal",
};

export default function BookingScreen() {
  const {
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
  } = useApp();
  const [filter, setFilter] = useState<Filter>("semua");

  const counts = useMemo(() => {
    const map: Record<string, number> = { semua: businessBookings.length };
    for (const status of FILTER_ORDER) {
      map[status] = businessBookings.filter((b) => b.status === status).length;
    }
    return map;
  }, [businessBookings]);

  const bookings = useMemo(() => {
    const filtered =
      filter === "semua"
        ? businessBookings
        : businessBookings.filter((b) => b.status === filter);
    return sortBookings(filtered);
  }, [businessBookings, filter]);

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
        title="Booking"
        subtitle={`${businessBookings.length} booking tercatat`}
        showBack={false}
        right={
          <IconButton
            icon="add"
            tone="primary"
            onPress={() => router.push("/booking-baru")}
            accessibilityLabel="Buat booking baru"
          />
        }
      />

      <SyncBanner />

      <ChipBar options={chipOptions} value={filter} onChange={setFilter} />

      {bookings.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={filter === "semua" ? "Belum ada booking" : "Tidak ada booking di filter ini"}
          description={
            filter === "semua"
              ? "Buat booking pertama untuk mencatat penyewaan mobil."
              : "Coba pilih filter lain."
          }
          actionLabel={filter === "semua" ? "Buat Booking" : undefined}
          onAction={filter === "semua" ? () => router.push("/booking-baru") : undefined}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              car={bookingCar(businessCars, booking.carId)}
              customer={bookingCustomer(businessCustomers, booking.customerId)}
              paymentStatus={paymentStatusFor(booking, businessPayments)}
              payments={businessPayments}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
