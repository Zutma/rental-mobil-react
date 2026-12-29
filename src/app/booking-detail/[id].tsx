import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import {
  BookingStatus as BookingStatusBadge,
  PaymentStatus as PaymentStatusBadge,
} from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals, paymentStatusFor } from "@/domain/booking";
import {
  formatDateRange,
  formatDateShort,
  formatDateTime,
  formatPhone,
  formatRupiah,
  formatTime,
} from "@/domain/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/domain/labels";
import { PaymentSheet } from "@/features/bookings/PaymentSheet";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { useApp } from "@/store/AppProvider";

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
    cancelBooking,
  } = useApp();
  const toast = useToast();

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const booking = businessBookings.find((b) => b.id === id);

  const payments = useMemo(() => {
    if (!booking) return [];
    return businessPayments
      .filter((p) => p.bookingId === booking.id)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [booking, businessPayments]);

  if (!booking) {
    return (
      <Screen>
        <AppHeader title="Detail Booking" />
        <EmptyState
          icon="calendar-outline"
          title="Booking tidak ditemukan"
          description="Data booking mungkin sudah dihapus atau bukan milik bisnis ini."
          actionLabel="Kembali ke Booking"
          onAction={() => router.replace("/booking")}
        />
      </Screen>
    );
  }

  const car = bookingCar(businessCars, booking.carId);
  const customer = bookingCustomer(businessCustomers, booking.customerId);
  const totals = bookingTotals(booking, businessPayments);
  const payStatus = paymentStatusFor(booking, businessPayments);
  const cancelled = booking.status === "batal";
  const paidOff = !cancelled && totals.remaining <= 0;

  const primaryAction = () => {
    if (booking.status === "akan_datang") {
      router.push(`/checkout/${booking.id}`);
    } else if (booking.status === "sedang_berjalan") {
      router.push(`/checkin/${booking.id}`);
    } else if (booking.status === "selesai") {
      router.push(`/invoice/${booking.id}`);
    }
  };

  const primaryLabel =
    booking.status === "akan_datang"
      ? "Check-out Mobil"
      : booking.status === "sedang_berjalan"
        ? "Check-in Mobil"
        : "Lihat Invoice";

  const primaryIcon =
    booking.status === "akan_datang"
      ? "log-out-outline"
      : booking.status === "sedang_berjalan"
        ? "log-in-outline"
        : "receipt-outline";

  const confirmCancel = async () => {
    setCancelOpen(false);
    setCancelling(true);
    const result = await cancelBooking(booking.id, "Dibatalkan melalui aplikasi");
    setCancelling(false);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal membatalkan booking.", "error");
      return;
    }
    toast.show("Booking dibatalkan.");
  };

  return (
    <Screen
      footer={
        cancelled ? undefined : (
          <Button
            label={primaryLabel}
            size="lg"
            icon={primaryIcon}
            onPress={primaryAction}
          />
        )
      }
    >
      <AppHeader
        title={booking.code}
        subtitle={car ? `${car.brand} ${car.model} · ${car.plate}` : "Detail booking"}
      />

      <Card padded={false} style={{ overflow: "hidden" }}>
        {car ? <CarPhoto car={car} height={150} rounded={0} /> : null}
        <View style={{ padding: 16, gap: 12 }}>
          <View style={styles.badgeRow}>
            <BookingStatusBadge status={booking.status} />
            <PaymentStatusBadge status={payStatus} />
          </View>

          <View style={styles.infoRow}>
            <IconBox name="car-sport-outline" size={36} iconSize={18} />
            <View style={{ flex: 1 }}>
              <AppText variant="title">
                {car ? `${car.brand} ${car.model}` : "Mobil tidak ditemukan"}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {car
                  ? `${car.plate} · ${formatRupiah(car.pricePerDay)}/hari`
                  : "-"}
              </AppText>
            </View>
          </View>

          <View style={styles.infoRow}>
            <IconBox name="person-outline" size={36} iconSize={18} />
            <View style={{ flex: 1 }}>
              <AppText variant="title">{customer?.name ?? "Pelanggan"}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {customer ? formatPhone(customer.phone) : "-"}
              </AppText>
            </View>
            {customer ? <Avatar name={customer.name} size={34} /> : null}
          </View>

          <View style={styles.infoRow}>
            <IconBox name="calendar-outline" size={36} iconSize={18} />
            <View style={{ flex: 1 }}>
              <AppText variant="title">
                {formatDateRange(booking.startAt, booking.endAt)}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {booking.durationDays} hari · ambil {formatTime(booking.startAt)}
              </AppText>
            </View>
          </View>

          {booking.notes ? (
            <View style={styles.noteBox}>
              <AppText variant="caption" color={colors.muted}>
                Catatan
              </AppText>
              <AppText variant="small">{booking.notes}</AppText>
            </View>
          ) : null}
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={styles.rowBetween}>
          <AppText variant="h3">Tagihan & Pembayaran</AppText>
          <PaymentStatusBadge status={payStatus} size="sm" />
        </View>

        <View style={styles.summaryRow}>
          <AppText variant="small" color={colors.muted}>
            Total tagihan
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(totals.billDue)}</AppText>
        </View>
        {totals.extraFee > 0 ? (
          <AppText variant="caption" color={colors.muted}>
            Sewa {booking.durationDays} hari {formatRupiah(booking.totalBill)} + biaya
            tambahan check-in {formatRupiah(totals.extraFee)}
          </AppText>
        ) : null}

        {cancelled ? (
          <View style={styles.cancelledBox}>
            <View style={styles.statusLine}>
              <Ionicons name="close-circle" size={18} color={colors.danger} />
              <AppText variant="smallStrong" color={colors.danger}>
                Booking dibatalkan
              </AppText>
            </View>
            <AppText variant="caption" color={colors.muted}>
              {totals.refunds > 0
                ? `Dana dikembalikan ${formatRupiah(totals.refunds)}`
                : "Tidak ada dana yang perlu dikembalikan."}
            </AppText>
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              <AppText variant="small" color={colors.muted}>
                Sudah dibayar
              </AppText>
              <AppText variant="bodyStrong">{formatRupiah(totals.billPaid)}</AppText>
            </View>
            <View style={styles.totalRow}>
              <AppText variant="title">Sisa tagihan</AppText>
              <AppText
                variant="h3"
                color={totals.remaining > 0 ? colors.primaryDark : colors.success}
              >
                {formatRupiah(totals.remaining)}
              </AppText>
            </View>

            {totals.remaining > 0 ? (
              <>
                <Button
                  label="Catat Pembayaran"
                  size="lg"
                  icon="cash-outline"
                  onPress={() => setPaymentOpen(true)}
                />
                <AppText variant="caption" color={colors.muted}>
                  Pembayaran bisa dicatat sebagian atau langsung lunas.
                </AppText>
              </>
            ) : paidOff ? (
              <View style={styles.paidBox}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <AppText variant="smallStrong" color={colors.success}>
                  Tagihan sudah lunas
                </AppText>
              </View>
            ) : null}
          </>
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Riwayat Pembayaran</AppText>
        {payments.length === 0 ? (
          <AppText variant="small" color={colors.muted}>
            Belum ada pembayaran dicatat.
          </AppText>
        ) : (
          payments.map((payment) => {
            const refund = payment.type === "refund";
            return (
              <View key={payment.id} style={styles.paymentRow}>
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallStrong">
                    {PAYMENT_TYPE_LABEL[payment.type]} ·{" "}
                    {PAYMENT_METHOD_LABEL[payment.method]}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {formatDateShort(payment.date)}
                    {payment.note ? ` · ${payment.note}` : ""}
                  </AppText>
                </View>
                <AppText
                  variant="bodyStrong"
                  color={refund ? colors.danger : colors.success}
                >
                  {refund ? "-" : ""}
                  {formatRupiah(payment.amount)}
                </AppText>
              </View>
            );
          })
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Aksi Booking</AppText>
        <Button
          label="Lihat Invoice"
          variant="secondary"
          icon="receipt-outline"
          onPress={() => router.push(`/invoice/${booking.id}`)}
        />
        {booking.status === "akan_datang" ? (
          <Button
            label="Batalkan Booking"
            variant="outline"
            icon="close-circle-outline"
            loading={cancelling}
            onPress={() => setCancelOpen(true)}
          />
        ) : null}
        {booking.cancelReason ? (
          <AppText variant="caption" color={colors.muted}>
            Alasan batal: {booking.cancelReason}
          </AppText>
        ) : null}
      </Card>

      {booking.checkout || booking.checkin ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Catatan Check-out & Check-in</AppText>
          {booking.checkout ? (
            <View style={styles.detailBox}>
              <AppText variant="label" color={colors.muted}>
                Check-out
              </AppText>
              <AppText variant="small">{formatDateTime(booking.checkout.at)}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {booking.checkout.odometer !== undefined
                  ? `Odometer ${booking.checkout.odometer.toLocaleString("id-ID")} km`
                  : "Odometer tidak dicatat"}
                {booking.checkout.fuelPercent !== undefined
                  ? ` · BBM ${booking.checkout.fuelPercent}%`
                  : ""}
                {booking.checkout.notes ? ` · ${booking.checkout.notes}` : ""}
              </AppText>
            </View>
          ) : null}

          {booking.checkin ? (
            <View style={styles.detailBox}>
              <AppText variant="label" color={colors.muted}>
                Check-in
              </AppText>
              <AppText variant="small">{formatDateTime(booking.checkin.at)}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {booking.checkin.odometer !== undefined
                  ? `Odometer ${booking.checkin.odometer.toLocaleString("id-ID")} km`
                  : "Odometer tidak dicatat"}
                {booking.checkin.fuelPercent !== undefined
                  ? ` · BBM ${booking.checkin.fuelPercent}%`
                  : ""}
                {booking.checkin.extraFee > 0
                  ? ` · Biaya tambahan ${formatRupiah(booking.checkin.extraFee)}`
                  : ""}
                {booking.checkin.notes ? ` · ${booking.checkin.notes}` : ""}
              </AppText>
            </View>
          ) : null}
        </Card>
      ) : null}

      {paymentOpen ? (
        <PaymentSheet
          booking={booking}
          visible
          onClose={() => setPaymentOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        visible={cancelOpen}
        title="Batalkan booking ini?"
        message="Booking akan ditandai batal. Pembayaran yang sudah masuk akan dicatat sebagai dana dikembalikan."
        confirmLabel="Ya, Batalkan"
        tone="danger"
        icon="close-circle-outline"
        onConfirm={() => void confirmCancel()}
        onCancel={() => setCancelOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  noteBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
    gap: 2,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  cancelledBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: 12,
    gap: 4,
  },
  statusLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  paidBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.successBg,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  detailBox: {
    gap: 2,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 12,
  },
});
