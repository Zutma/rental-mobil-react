import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import { formatDateRange, formatRupiah, formatTime } from "@/domain/format";
import type { Booking, BookingStatus, Car, Customer, Payment, PaymentStatus } from "@/domain/types";

import { AppText } from "./ui/AppText";
import { BookingStatus as BookingStatusBadge, PaymentStatus as PaymentStatusBadge } from "./ui/Badge";
import { Card } from "./ui/Card";

export function BookingCard({
  booking,
  car,
  customer,
  paymentStatus,
  payments = [],
  showCustomer = true,
}: {
  booking: Booking;
  car?: Car;
  customer?: Customer;
  paymentStatus: PaymentStatus;
  payments?: Payment[];
  showCustomer?: boolean;
}) {
  const totals = bookingTotals(booking, payments);
  return (
    <Card
      onPress={() => router.push(`/booking-detail/${booking.id}`)}
      accessibilityLabel={`Booking ${booking.code}, ${car ? `${car.brand} ${car.model}` : "mobil"}`}
      style={{ gap: 9 }}
    >
      <View style={styles.topRow}>
        <View style={styles.codePill}>
          <AppText variant="tiny" weight="bold" color={colors.muted}>
            {booking.code}
          </AppText>
        </View>
        <View style={styles.badges}>
          <BookingStatusBadge status={booking.status as BookingStatus} size="sm" />
          <PaymentStatusBadge status={paymentStatus} size="sm" />
        </View>
      </View>

      <View style={styles.carRow}>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="title" numberOfLines={1}>
            {car ? `${car.brand} ${car.model}` : "Mobil tidak ditemukan"}
          </AppText>
          {car ? (
            <AppText variant="caption" color={colors.muted}>
              {car.plate}
            </AppText>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={15} color={colors.muted} />
        <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
          {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari ·{" "}
          {formatTime(booking.startAt)}
        </AppText>
      </View>

      {showCustomer ? (
        <View style={styles.metaRow}>
          <Ionicons name="person-outline" size={15} color={colors.muted} />
          <AppText variant="small" color={colors.muted} style={{ flex: 1 }} numberOfLines={1}>
            {customer?.name ?? "Pelanggan"}
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(totals.billDue)}</AppText>
        </View>
      ) : (
        <AppText variant="bodyStrong" align="right">
          {formatRupiah(totals.billDue)}
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  codePill: {
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  carRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
});
