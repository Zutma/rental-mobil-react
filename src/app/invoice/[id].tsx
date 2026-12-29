import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Share, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BusinessLogo } from "@/components/ui/Avatar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import {
  formatDateRange,
  formatDateShort,
  formatPhone,
  formatRupiah,
  formatTime,
  whatsappLink,
} from "@/domain/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/domain/labels";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { useApp } from "@/store/AppProvider";

export default function InvoiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    business,
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
  } = useApp();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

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
        <AppHeader title="Invoice" />
        <EmptyState
          icon="receipt-outline"
          title="Invoice tidak ditemukan"
          description="Data booking untuk invoice ini tidak tersedia di bisnis Anda."
          actionLabel="Kembali ke Booking"
          onAction={() => router.replace("/booking")}
        />
      </Screen>
    );
  }

  const car = bookingCar(businessCars, booking.carId);
  const customer = bookingCustomer(businessCustomers, booking.customerId);
  const totals = bookingTotals(booking, businessPayments);
  const cancelled = booking.status === "batal";

  const statusLabel = cancelled
    ? "DIBATALKAN"
    : totals.billPaid > 0 && totals.remaining === 0
      ? "LUNAS"
      : totals.billPaid > 0
        ? "DIBAYAR SEBAGIAN"
        : "BELUM BAYAR";
  const statusTone: BadgeTone = cancelled
    ? "danger"
    : statusLabel === "LUNAS"
      ? "success"
      : statusLabel === "DIBAYAR SEBAGIAN"
        ? "warning"
        : "neutral";

  const invoiceNo = `INV-${booking.code}`;
  const carLabel = car ? `${car.brand} ${car.model}` : "Mobil";

  const invoiceText = [
    business?.name ?? "RentalKu",
    business?.address ? `${business.address}${business.city ? `, ${business.city}` : ""}` : "",
    business?.whatsapp ? `WA: ${formatPhone(business.whatsapp)}` : "",
    "",
    `INVOICE ${invoiceNo}`,
    `Tanggal: ${formatDateShort(booking.createdAt)}`,
    `Status: ${statusLabel}`,
    "",
    `Pelanggan: ${customer?.name ?? "-"}`,
    customer ? `No. HP: ${formatPhone(customer.phone)}` : "",
    `Mobil: ${carLabel}${car ? ` (${car.plate})` : ""}`,
    `Jadwal: ${formatDateRange(booking.startAt, booking.endAt)} · ${booking.durationDays} hari · ${formatTime(booking.startAt)}`,
    "",
    `Sewa ${booking.durationDays} hari x ${formatRupiah(booking.pricePerDay)}: ${formatRupiah(booking.totalBill)}`,
    totals.extraFee > 0 ? `Biaya tambahan check-in: ${formatRupiah(totals.extraFee)}` : "",
    `Total tagihan: ${formatRupiah(totals.billDue)}`,
    `Sudah dibayar: ${formatRupiah(totals.billPaid)}`,
    `Sisa tagihan: ${formatRupiah(totals.remaining)}`,
    "",
    "Pembayaran:",
    ...(payments.length > 0
      ? payments.map(
          (p) =>
            `- ${formatDateShort(p.date)} · ${PAYMENT_TYPE_LABEL[p.type]} ${formatRupiah(p.amount)} · ${PAYMENT_METHOD_LABEL[p.method]}${p.note ? ` · ${p.note}` : ""}`,
        )
      : ["Belum ada pembayaran."]),
    "",
    "Terima kasih telah menggunakan RentalKu.",
  ]
    .filter((line, index, arr) => line !== "" || arr[index - 1] !== "")
    .join("\n");

  const copyInvoice = async () => {
    await Clipboard.setStringAsync(invoiceText);
    toast.show("Teks invoice disalin.");
  };

  const sendWhatsApp = async () => {
    if (!customer) return;
    setBusy(true);
    try {
      const url = whatsappLink(customer.phone, invoiceText);
      await Linking.openURL(url);
    } catch {
      await Share.share({
        title: `Invoice ${invoiceNo}`,
        message: invoiceText,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <View style={styles.footerRow}>
          <Button
            label="Salin"
            variant="outline"
            icon="copy-outline"
            fullWidth={false}
            style={{ flex: 1 }}
            onPress={copyInvoice}
          />
          <Button
            label="Kirim WhatsApp"
            icon="logo-whatsapp"
            fullWidth={false}
            loading={busy}
            style={{ flex: 1.4 }}
            onPress={sendWhatsApp}
          />
        </View>
      }
    >
      <AppHeader title="Invoice" subtitle={invoiceNo} />

      <Card style={{ gap: 12 }}>
        <View style={styles.businessRow}>
          <BusinessLogo uri={business?.logoUri} size={46} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="h3">{business?.name ?? "RentalKu"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {[business?.address, business?.city].filter(Boolean).join(", ") || "-"}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              WA {formatPhone(business?.whatsapp ?? "")} · {business?.email ?? "-"}
            </AppText>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.rowBetween}>
          <View style={{ gap: 2 }}>
            <AppText variant="caption" color={colors.muted}>
              Nomor invoice
            </AppText>
            <AppText variant="bodyStrong">{invoiceNo}</AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <Badge label={statusLabel} tone={statusTone} />
            <AppText variant="tiny" color={colors.muted}>
              {formatDateShort(booking.createdAt)}
            </AppText>
          </View>
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <AppText variant="h3">Pelanggan & Mobil</AppText>
        <View style={{ gap: 2 }}>
          <AppText variant="title">{customer?.name ?? "Pelanggan"}</AppText>
          <AppText variant="caption" color={colors.muted}>
            {customer ? formatPhone(customer.phone) : "-"}
          </AppText>
        </View>
        <View style={styles.divider} />
        <View style={{ gap: 2 }}>
          <AppText variant="title">
            {carLabel}
            {car ? ` · ${car.plate}` : ""}
          </AppText>
          <AppText variant="caption" color={colors.muted}>
            {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari ·{" "}
            {formatTime(booking.startAt)}
          </AppText>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Rincian Tagihan</AppText>
        <View style={styles.summaryRow}>
          <AppText variant="small" color={colors.muted}>
            Sewa {booking.durationDays} hari × {formatRupiah(booking.pricePerDay)}
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(booking.totalBill)}</AppText>
        </View>
        {totals.extraFee > 0 ? (
          <View style={styles.summaryRow}>
            <AppText variant="small" color={colors.muted}>
              Biaya tambahan check-in
            </AppText>
            <AppText variant="bodyStrong">{formatRupiah(totals.extraFee)}</AppText>
          </View>
        ) : null}
        <View style={styles.summaryRow}>
          <AppText variant="small" color={colors.muted}>
            Sudah dibayar
          </AppText>
          <AppText variant="bodyStrong">{formatRupiah(totals.billPaid)}</AppText>
        </View>
        <View style={styles.totalRow}>
          <AppText variant="title">{cancelled ? "Status" : "Sisa tagihan"}</AppText>
          <AppText
            variant="h2"
            color={cancelled ? colors.danger : totals.remaining > 0 ? colors.primaryDark : colors.success}
          >
            {cancelled ? "Dibatalkan" : formatRupiah(totals.remaining)}
          </AppText>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <AppText variant="h3">Riwayat Pembayaran</AppText>
        {payments.length === 0 ? (
          <AppText variant="small" color={colors.muted}>
            Belum ada pembayaran.
          </AppText>
        ) : (
          payments.map((payment) => {
            const refund = payment.type === "refund";
            return (
              <View key={payment.id} style={styles.paymentRow}>
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="smallStrong">
                    {PAYMENT_TYPE_LABEL[payment.type]} · {PAYMENT_METHOD_LABEL[payment.method]}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {formatDateShort(payment.date)}
                    {payment.note ? ` · ${payment.note}` : ""}
                  </AppText>
                </View>
                <AppText variant="bodyStrong" color={refund ? colors.danger : colors.success}>
                  {refund ? "-" : ""}
                  {formatRupiah(payment.amount)}
                </AppText>
              </View>
            );
          })
        )}
      </Card>

      {booking.notes ? (
        <Card style={{ gap: 4 }}>
          <AppText variant="label" color={colors.muted}>
            Catatan
          </AppText>
          <AppText variant="small">{booking.notes}</AppText>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  businessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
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
    paddingTop: 10,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  footerRow: {
    flexDirection: "row",
    gap: 8,
  },
});
