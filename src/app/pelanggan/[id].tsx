import { router, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/theme";
import { paymentStatusFor } from "@/domain/booking";
import { formatPhone } from "@/domain/format";
import { useApp } from "@/store/AppProvider";
import {
  bookingCar,
  sortBookings,
} from "@/features/bookings/helpers";

export default function PelangganDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessCustomers,
    businessBookings,
    businessCars,
    businessPayments,
  } = useApp();

  const customer = businessCustomers.find((c) => c.id === id);

  const bookings = useMemo(
    () => sortBookings(businessBookings.filter((b) => b.customerId === id)),
    [businessBookings, id],
  );

  if (!customer) {
    return (
      <Screen>
        <AppHeader title="Detail Pelanggan" />
        <EmptyState
          icon="person-outline"
          title="Pelanggan tidak ditemukan"
          description="Data pelanggan mungkin sudah dihapus atau bukan milik bisnis ini."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <AppHeader title={customer.name} subtitle="Detail pelanggan" />

      <Card style={{ gap: 14 }}>
        <View style={styles.headerRow}>
          <Avatar name={customer.name} size={54} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={styles.nameRow}>
              <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                {customer.name}
              </AppText>
              {customer.isBlacklisted ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
            </View>
            <AppText variant="small" color={colors.muted}>
              {formatPhone(customer.phone)}
            </AppText>
            {customer.address ? (
              <AppText variant="caption" color={colors.muted}>
                {customer.address}
              </AppText>
            ) : null}
          </View>
        </View>

        {customer.isBlacklisted ? (
          <AppText variant="caption" color={colors.danger}>
            Pelanggan berstatus blacklist dan tidak dapat dipilih untuk booking baru.
          </AppText>
        ) : null}

        <View style={{ gap: 8 }}>
          {!customer.isBlacklisted ? (
            <Button
              label="Buat Booking"
              icon="add-circle-outline"
              onPress={() => router.push(`/booking-baru?customerId=${customer.id}`)}
            />
          ) : null}
          <Button
            label="Edit Pelanggan"
            variant="outline"
            icon="create-outline"
            onPress={() => router.push(`/pelanggan/edit/${customer.id}`)}
          />
        </View>
      </Card>

      <View>
        <AppText variant="h3" style={{ marginBottom: 10 }}>
          Riwayat Booking ({bookings.length})
        </AppText>
        {bookings.length === 0 ? (
          <Card>
            <AppText variant="small" color={colors.muted} align="center">
              Belum ada booking untuk pelanggan ini.
            </AppText>
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                car={bookingCar(businessCars, booking.carId)}
                customer={customer}
                paymentStatus={paymentStatusFor(booking, businessPayments)}
                payments={businessPayments}
                showCustomer={false}
              />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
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
