import { router } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TopBarBrand } from "@/components/ui/Header";
import { SectionTitle } from "@/components/ui/Layout";
import { AppRefreshControl } from "@/components/ui/Refresh";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/ui/SyncBanner";
import { colors } from "@/constants/theme";
import { paymentStatusFor } from "@/domain/booking";
import { addMonths, startOfMonth } from "@/domain/date";
import { formatDateLong, formatMonthYear, formatRupiah } from "@/domain/format";
import { revenueInRange } from "@/domain/reports";
import { useApp } from "@/store/AppProvider";
import {
  bookingCar,
  bookingCustomer,
  bookingsOverlappingDay,
  sortBookings,
} from "@/features/bookings/helpers";

export default function BerandaScreen() {
  const {
    business,
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
    currentUser,
    isOwner,
  } = useApp();

  const now = new Date();
  const todayBookings = useMemo(
    () => sortBookings(bookingsOverlappingDay(businessBookings, now)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [businessBookings],
  );
  const activeBookings = businessBookings.filter(
    (b) => b.status === "akan_datang" || b.status === "sedang_berjalan",
  ).length;
  const rentedCars = businessCars.filter((c) => c.status === "disewa");
  const monthRevenue = useMemo(() => {
    const start = startOfMonth(now);
    return revenueInRange(businessPayments, start, addMonths(start, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessPayments]);

  const firstName = (currentUser?.name ?? "").split(" ")[0] || "Pengguna";

  return (
    <Screen
      withTabBar
      contentStyle={{ gap: 16 }}
      refreshControl={<AppRefreshControl />}
    >
      <TopBarBrand
        right={<Avatar name={currentUser?.name ?? "Pengguna"} size={38} />}
      />

      <SyncBanner />

      <View style={{ gap: 2 }}>
        <AppText variant="h1">Halo, {firstName}</AppText>
        <AppText variant="small" color={colors.muted}>
          {business?.name ?? "Bisnis Anda"} · {formatDateLong(now)}
        </AppText>
      </View>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Booking hari ini
          </AppText>
          <AppText variant="display">{todayBookings.length}</AppText>
          <AppText variant="tiny" color={colors.subtle}>
            {activeBookings} booking aktif
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Mobil disewa
          </AppText>
          <AppText variant="display">{rentedCars.length}</AppText>
          <AppText variant="tiny" color={colors.subtle}>
            dari {businessCars.filter((c) => c.status !== "arsip").length} mobil aktif
          </AppText>
        </Card>
      </View>

      {isOwner ? (
        <Card style={{ gap: 4 }}>
          <AppText variant="caption" color={colors.muted}>
            Uang masuk · {formatMonthYear(now)}
          </AppText>
          <AppText variant="h1" color={colors.primaryDark}>
            {formatRupiah(monthRevenue)}
          </AppText>
          <AppText variant="tiny" color={colors.subtle}>
            Pembayaran masuk dikurangi pengembalian dana bulan ini
          </AppText>
        </Card>
      ) : null}

      <Button
        label="Buat Booking"
        size="lg"
        icon="add-circle-outline"
        onPress={() => router.push("/booking-baru")}
      />

      <View>
        <SectionTitle title="Booking Hari Ini" />
        {todayBookings.length === 0 ? (
          <Card>
            <AppText variant="small" color={colors.muted} align="center">
              Tidak ada booking hari ini.
            </AppText>
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {todayBookings.map((booking) => (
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
      </View>

      {rentedCars.length > 0 ? (
        <View>
          <SectionTitle title="Mobil Sedang Disewa" />
          <View style={{ gap: 10 }}>
            {rentedCars.map((car) => (
              <Card key={car.id} onPress={() => router.push(`/kendaraan/${car.id}`)}>
                <View style={styles.carRow}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="title">
                      {car.brand} {car.model}
                    </AppText>
                    <AppText variant="caption" color={colors.muted}>
                      {car.plate} · {formatRupiah(car.pricePerDay)}/hari
                    </AppText>
                  </View>
                  <AppText variant="smallStrong" color={colors.primaryDark}>
                    Disewa
                  </AppText>
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    gap: 2,
  },
  carRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
