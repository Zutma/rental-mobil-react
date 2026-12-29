import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Pressable, Share, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BusinessLogo } from "@/components/ui/Avatar";
import { StatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals } from "@/domain/booking";
import {
  formatDateRange,
  formatDateShort,
  formatDateTime,
  formatPhone,
  formatRupiah,
  whatsappLink,
} from "@/domain/format";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_TYPE_LABEL,
} from "@/domain/labels";
import type { Booking, Business, Customer, Payment } from "@/domain/types";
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
  const [copied, setCopied] = useState(false);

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
    : totals.remaining === 0 && totals.billPaid > 0
      ? "LUNAS"
      : totals.billPaid > 0
        ? "DIBAYAR SEBAGIAN"
        : "BELUM BAYAR";
  const statusTone: "success" | "warning" | "danger" | "neutral" = cancelled
    ? "danger"
    : statusLabel === "LUNAS"
      ? "success"
      : statusLabel === "DIBAYAR SEBAGIAN"
        ? "warning"
        : "neutral";

  const invoiceNo = `INV-${booking.code}`;
  const issuedDate = formatDateShort(booking.createdAt);
  const paidBeforeCancel = totals.billPayments + totals.depositPaid;

  const additionalRows: { label: string; value: number }[] = booking.checkin
    ? [
        {
          label: `Denda keterlambatan${booking.checkin.lateHours > 0 ? ` (${booking.checkin.lateHours.toFixed(1)} jam)` : ""}`,
          value: booking.checkin.lateFee,
        },
        {
          label: `Km lebih (${booking.checkin.extraKm.toLocaleString("id-ID")} km × Rp1.500)`,
          value: booking.checkin.extraKmFee,
        },
        { label: "Biaya BBM", value: booking.checkin.fuelFee },
        { label: "Biaya kerusakan / kebersihan", value: booking.checkin.damageFee },
      ].filter((row) => row.value > 0)
    : [];

  const invoiceText = buildInvoiceText({
    business,
    booking,
    carLabel: car ? `${car.brand} ${car.model}` : "Mobil",
    plate: car?.plate ?? "-",
    customer,
    payments,
    invoiceNo,
    issuedDate,
    statusLabel,
    cancelled,
    paidBeforeCancel,
    totals,
    additionalRows,
  });

  const copyInvoice = async () => {
    await Clipboard.setStringAsync(invoiceText);
    setCopied(true);
    toast.show("Teks invoice disalin.");
    setTimeout(() => setCopied(false), 2000);
  };

  const shareInvoice = async () => {
    try {
      await Share.share({
        title: `Invoice ${invoiceNo} · ${business?.name ?? "RentalKu"}`,
        message: invoiceText,
      });
    } catch {
      toast.show("Gagal membuka menu bagikan. Salin teks invoice sebagai alternatif.", "error");
    }
  };

  const sendWhatsApp = () => {
    if (!customer) {
      toast.show("Data pelanggan tidak tersedia.", "error");
      return;
    }
    void Linking.openURL(
      whatsappLink(customer.phone, invoiceText),
    ).catch(() => toast.show("WhatsApp tidak dapat dibuka di perangkat ini.", "error"));
  };

  return (
    <Screen
      footer={
        <View style={{ flexDirection: "row", gap: 9 }}>
          <Button
            label={copied ? "Tersalin" : "Salin"}
            icon={copied ? "checkmark-circle-outline" : "copy-outline"}
            variant="outline"
            size="lg"
            style={{ flex: 1 }}
            onPress={copyInvoice}
          />
          <Button
            label="Bagikan Invoice"
            icon="share-social-outline"
            size="lg"
            style={{ flex: 1.4 }}
            onPress={shareInvoice}
          />
        </View>
      }
    >
      <AppHeader
        title="Invoice"
        subtitle={invoiceNo}
        right={
          <Pressable
            onPress={() => router.push(`/booking-detail/${booking.id}`)}
            accessibilityRole="button"
            accessibilityLabel="Lihat detail booking"
            style={styles.headerLink}
          >
            <Ionicons name="calendar-outline" size={15} color={colors.primaryDark} />
            <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
              Booking
            </AppText>
          </Pressable>
        }
      />

      {cancelled ? (
        <InfoBanner
          tone="danger"
          icon="close-circle-outline"
          title="Booking dibatalkan"
          message={`${booking.cancelledAt ? formatDateTime(booking.cancelledAt) : ""}${booking.cancelReason ? ` · Alasan: ${booking.cancelReason}` : ""}${totals.refunds > 0 ? ` · Refund ${formatRupiah(totals.refunds)} telah dicatat.` : ""}`}
        />
      ) : null}

      {/* ---------- Kertas invoice ---------- */}
      <Card style={styles.paper}>
        {/* Kop */}
        <View style={styles.kopRow}>
          <BusinessLogo uri={business?.logoUri} size={48} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="h3" numberOfLines={1}>
              {business?.name ?? "RentalKu"}
            </AppText>
            <AppText variant="caption" color={colors.muted} numberOfLines={2}>
              {[business?.address, business?.city].filter(Boolean).join(", ") || "Rental mobil"}
            </AppText>
            {business?.whatsapp ? (
              <AppText variant="caption" color={colors.muted}>
                {formatPhone(business.whatsapp)}
                {business.email ? ` · ${business.email}` : ""}
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={styles.dashed} />

        <View style={styles.titleRow}>
          <View style={{ gap: 2 }}>
            <AppText variant="h1">INVOICE</AppText>
            <AppText variant="small" color={colors.muted}>
              {invoiceNo} · {issuedDate}
            </AppText>
          </View>
          <StatusPill
            label={statusLabel}
            bg={
              statusTone === "success"
                ? colors.successBg
                : statusTone === "warning"
                  ? colors.warningBg
                  : statusTone === "danger"
                    ? colors.dangerBg
                    : colors.surfaceWarm
            }
            fg={
              statusTone === "success"
                ? colors.success
                : statusTone === "warning"
                  ? colors.warning
                  : statusTone === "danger"
                    ? colors.danger
                    : colors.muted
            }
          />
        </View>

        {/* Ditagihkan kepada */}
        <View style={styles.block}>
          <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.blockLabel}>
            DITAGIHKAN KEPADA
          </AppText>
          <AppText variant="title">{customer?.name ?? "Pelanggan"}</AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="logo-whatsapp" size={13} color={colors.muted} />
            <AppText variant="caption" color={colors.muted}>
              {customer ? formatPhone(customer.phone) : "-"}
            </AppText>
          </View>
          {customer?.address ? (
            <AppText variant="caption" color={colors.muted}>
              {customer.address}
            </AppText>
          ) : null}
        </View>

        {/* Detail sewa */}
        <View style={styles.block}>
          <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.blockLabel}>
            DETAIL SEWA
          </AppText>
          <InvoiceRow label="Kode booking" value={booking.code} />
          <InvoiceRow
            label="Mobil"
            value={car ? `${car.brand} ${car.model}` : "Mobil"}
            sub={car ? `${car.plate} · ${car.transmission} · ${car.color}` : undefined}
          />
          <InvoiceRow
            label="Tanggal sewa"
            value={formatDateRange(booking.startAt, booking.endAt)}
            sub={`${booking.durationDays} hari · ambil ${formatDateTime(booking.startAt)} · kembali ${formatDateTime(booking.endAt)}`}
          />
          {booking.pickupLocation ? (
            <InvoiceRow label="Lokasi ambil" value={booking.pickupLocation} />
          ) : null}
        </View>

        <View style={styles.dashed} />

        {/* Rincian biaya */}
        <View style={styles.block}>
          <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.blockLabel}>
            RINCIAN BIAYA
          </AppText>
          <InvoiceRow
            label={`Sewa ${booking.durationDays} hari × ${formatRupiah(booking.pricePerDay)}`}
            value={formatRupiah(booking.rentalSubtotal)}
            strongValue
          />
          <InvoiceRow
            label="Antar-jemput mobil"
            value={booking.addonDelivery ? formatRupiah(booking.addonFee) : "Tidak dipilih"}
            muted={!booking.addonDelivery}
            strongValue={booking.addonDelivery}
          />
          {additionalRows.map((row) => (
            <InvoiceRow
              key={row.label}
              label={row.label}
              value={formatRupiah(row.value)}
              strongValue
            />
          ))}
          <View style={styles.thin} />
          <InvoiceRow
            label={booking.checkin ? "Total tagihan akhir" : "Total tagihan"}
            value={formatRupiah(cancelled ? booking.totalBill : totals.billDue)}
            total
          />
          {booking.checkin && booking.checkin.totalAdditional > 0 ? (
            <InvoiceRow
              label="Biaya tambahan check-in"
              value={formatRupiah(booking.checkin.totalAdditional)}
              muted
            />
          ) : null}
        </View>

        {/* Pembayaran */}
        <View style={styles.block}>
          <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.blockLabel}>
            PEMBAYARAN
          </AppText>
          {payments.length === 0 ? (
            <AppText variant="small" color={colors.muted}>
              Belum ada pembayaran tercatat.
            </AppText>
          ) : (
            <View style={{ gap: 8 }}>
              {payments.map((payment) => (
                <PaymentLine key={payment.id} payment={payment} />
              ))}
            </View>
          )}
        </View>

        {/* Deposit */}
        {(totals.depositPaid > 0 || booking.checkin) && !cancelled ? (
          <View style={styles.block}>
            <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.blockLabel}>
              DEPOSIT JAMINAN
            </AppText>
            <SummaryRow label="Deposit diterima" value={formatRupiah(totals.depositPaid)} />
            {booking.checkin ? (
              <>
                <SummaryRow
                  label="Dipakai untuk biaya tambahan"
                  value={`-${formatRupiah(booking.checkin.depositUsed)}`}
                />
                <SummaryRow
                  label="Dikembalikan ke pelanggan"
                  value={formatRupiah(booking.checkin.depositReturned)}
                />
              </>
            ) : (
              <>
                <SummaryRow
                  label="Status deposit"
                  value={`${formatRupiah(Math.max(0, totals.depositPaid - totals.depositUsed - totals.depositReturned))} ditahan`}
                />
                <AppText variant="caption" color={colors.muted}>
                  Deposit ditahan terpisah dan tidak dihitung sebagai pendapatan. Deposit dipakai
                  untuk menutup biaya tambahan saat check-in, sisanya dikembalikan.
                </AppText>
              </>
            )}
          </View>
        ) : null}

        <View style={styles.dashed} />

        {/* Ringkasan akhir */}
        {cancelled ? (
          <View style={{ gap: 7 }}>
            <SummaryRow label="Total nilai booking" value={formatRupiah(booking.totalBill)} />
            <SummaryRow label="Dana diterima sebelum batal" value={formatRupiah(paidBeforeCancel)} />
            <View style={[styles.grandBox, { backgroundColor: colors.dangerBg }]}>
              <AppText variant="smallStrong" color={colors.danger} style={{ flex: 1 }}>
                Refund tercatat
              </AppText>
              <AppText variant="h2" color={colors.danger}>
                {formatRupiah(totals.refunds)}
              </AppText>
            </View>
          </View>
        ) : (
          <View style={{ gap: 7 }}>
            <SummaryRow label="Total tagihan" value={formatRupiah(totals.billDue)} />
            <SummaryRow
              label="Telah dibayar"
              value={`-${formatRupiah(totals.billPaid)}`}
              valueColor={totals.billPaid > 0 ? colors.success : colors.muted}
            />
            <View
              style={[
                styles.grandBox,
                { backgroundColor: totals.remaining > 0 ? colors.warningBg : colors.successBg },
              ]}
            >
              <View style={{ flex: 1, gap: 1 }}>
                <AppText
                  variant="smallStrong"
                  color={totals.remaining > 0 ? colors.warning : colors.success}
                >
                  {totals.remaining > 0 ? "Sisa tagihan" : "Pembayaran lunas"}
                </AppText>
                <AppText variant="tiny" color={colors.muted}>
                  {totals.remaining > 0
                    ? "Mohon selesaikan pembayaran sebelum pengembalian mobil."
                    : "Terima kasih, seluruh tagihan sudah dibayar."}
                </AppText>
              </View>
              <AppText
                variant="h2"
                color={totals.remaining > 0 ? colors.warning : colors.success}
              >
                {formatRupiah(totals.remaining)}
              </AppText>
            </View>
            {totals.billPaid > 0 && !booking.checkin ? (
              <AppText variant="caption" color={colors.muted}>
                * Pembayaran mencakup {formatRupiah(totals.billPayments)} tagihan sewa dan{" "}
                {formatRupiah(totals.depositPaid)} deposit jaminan.
              </AppText>
            ) : null}
          </View>
        )}

        <View style={styles.dashed} />

        <View style={{ gap: 4, alignItems: "center" }}>
          <AppText variant="smallStrong" align="center">
            Terima kasih telah menyewa di {business?.name ?? "RentalKu"}.
          </AppText>
          <AppText variant="caption" color={colors.muted} align="center">
            Invoice dibuat otomatis oleh RentalKu (demo lokal). Harga dalam Rupiah dan sudah termasuk
            ketentuan sewa yang tercatat.
          </AppText>
          <View style={styles.demoPill}>
            <Ionicons name="document-text-outline" size={12} color={colors.muted} />
            <AppText variant="tiny" color={colors.muted}>
              {PAYMENT_STATUS_LABEL[
                cancelled
                  ? "refund"
                  : totals.remaining === 0 && totals.billPaid > 0
                    ? "lunas"
                    : totals.billPaid > 0
                      ? "dp"
                      : "belum_bayar"
              ]}
            </AppText>
          </View>
        </View>
      </Card>

      {/* Aksi tambahan */}
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          <IconBox name="paper-plane-outline" size={34} iconSize={17} />
          <View style={{ flex: 1 }}>
            <AppText variant="smallStrong">Kirim invoice ke pelanggan</AppText>
            <AppText variant="caption" color={colors.muted}>
              Salin teks, bagikan, atau kirim langsung lewat WhatsApp.
            </AppText>
          </View>
        </View>
        <Button
          label="Kirim via WhatsApp"
          icon="logo-whatsapp"
          variant="success"
          size="sm"
          onPress={sendWhatsApp}
        />
        <Button
          label="Kembali ke Detail Booking"
          icon="calendar-outline"
          variant="outline"
          size="sm"
          onPress={() => router.push(`/booking-detail/${booking.id}`)}
        />
      </Card>
    </Screen>
  );
}

function InvoiceRow({
  label,
  value,
  sub,
  muted = false,
  strongValue = false,
  total = false,
}: {
  label: string;
  value: string;
  sub?: string;
  muted?: boolean;
  strongValue?: boolean;
  total?: boolean;
}) {
  return (
    <View style={styles.invoiceRow}>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText
          variant={total ? "bodyStrong" : "small"}
          color={muted ? colors.subtle : total ? colors.text : colors.muted}
        >
          {label}
        </AppText>
        {sub ? (
          <AppText variant="caption" color={colors.muted}>
            {sub}
          </AppText>
        ) : null}
      </View>
      <AppText
        variant={total ? "title" : strongValue ? "smallStrong" : "small"}
        color={muted ? colors.subtle : colors.text}
        style={{ flexShrink: 1, textAlign: "right", maxWidth: "52%" }}
      >
        {value}
      </AppText>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant="smallStrong" color={valueColor ?? colors.text}>
        {value}
      </AppText>
    </View>
  );
}

function PaymentLine({ payment }: { payment: Payment }) {
  const isRefund = payment.type === "refund";
  return (
    <View style={styles.paymentLine}>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="smallStrong">
          {PAYMENT_TYPE_LABEL[payment.type]}
          {payment.isInitial ? " (awal)" : ""}
        </AppText>
        <AppText variant="caption" color={colors.muted}>
          {formatDateShort(payment.date)} · {PAYMENT_METHOD_LABEL[payment.method]}
          {payment.note ? ` · ${payment.note}` : ""}
        </AppText>
      </View>
      <AppText variant="smallStrong" color={isRefund ? colors.danger : colors.success}>
        {isRefund ? "-" : "+"}
        {formatRupiah(payment.amount)}
      </AppText>
    </View>
  );
}

function buildInvoiceText({
  business,
  booking,
  carLabel,
  plate,
  customer,
  payments,
  invoiceNo,
  issuedDate,
  statusLabel,
  cancelled,
  paidBeforeCancel,
  totals,
  additionalRows,
}: {
  business: Business | null;
  booking: Booking;
  carLabel: string;
  plate: string;
  customer?: Customer;
  payments: Payment[];
  invoiceNo: string;
  issuedDate: string;
  statusLabel: string;
  cancelled: boolean;
  paidBeforeCancel: number;
  totals: ReturnType<typeof bookingTotals>;
  additionalRows: { label: string; value: number }[];
}): string {
  const lines: string[] = [
    `INVOICE ${invoiceNo}`,
    business?.name ?? "RentalKu",
    [business?.address, business?.city].filter(Boolean).join(", "),
    business?.whatsapp ? `WA ${formatPhone(business.whatsapp)}` : "",
    "",
    `Status: ${statusLabel}`,
    `Tanggal: ${issuedDate}`,
    "",
    "Ditagihkan kepada:",
    customer?.name ?? "Pelanggan",
    customer ? formatPhone(customer.phone) : "",
    "",
    "Detail sewa:",
    `- Kode booking: ${booking.code}`,
    `- Mobil: ${carLabel} (${plate})`,
    `- Tanggal: ${formatDateRange(booking.startAt, booking.endAt)} (${booking.durationDays} hari)`,
    booking.pickupLocation ? `- Lokasi ambil: ${booking.pickupLocation}` : "",
    "",
    "Rincian biaya:",
    `- Sewa ${booking.durationDays} hari x ${formatRupiah(booking.pricePerDay)}: ${formatRupiah(booking.rentalSubtotal)}`,
    booking.addonDelivery ? `- Antar-jemput mobil: ${formatRupiah(booking.addonFee)}` : "",
    ...additionalRows.map((row) => `- ${row.label}: ${formatRupiah(row.value)}`),
    `Total tagihan: ${formatRupiah(cancelled ? booking.totalBill : totals.billDue)}`,
    "",
  ];
  if (cancelled) {
    lines.push(
      `Dana diterima sebelum batal: ${formatRupiah(paidBeforeCancel)}`,
      `Refund tercatat: ${formatRupiah(totals.refunds)}`,
    );
  } else {
    lines.push(
      `Telah dibayar: ${formatRupiah(totals.billPaid)}`,
      `Sisa tagihan: ${formatRupiah(totals.remaining)}`,
    );
    if (totals.depositPaid > 0 || booking.checkin) {
      lines.push(
        "",
        "Deposit jaminan:",
        `- Diterima: ${formatRupiah(totals.depositPaid)}`,
        `- Dipakai: ${formatRupiah(totals.depositUsed)}`,
        `- Dikembalikan: ${formatRupiah(totals.depositReturned)}`,
      );
    }
  }
  lines.push(
    "",
    "Pembayaran:",
    ...(payments.length > 0
      ? payments.map(
          (p) =>
            `- ${formatDateShort(p.date)} · ${PAYMENT_TYPE_LABEL[p.type]} ${formatRupiah(p.amount)} · ${PAYMENT_METHOD_LABEL[p.method]}${p.note ? ` · ${p.note}` : ""}`,
        )
      : ["- Belum ada pembayaran"]),
    "",
    `Terima kasih telah menyewa di ${business?.name ?? "RentalKu"}.`,
  );
  return lines.filter((line) => line !== null).join("\n");
}

const styles = StyleSheet.create({
  headerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.tint,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  paper: {
    gap: 13,
    padding: 16,
  },
  kopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  dashed: {
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderStrong,
  },
  thin: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  block: {
    gap: 7,
  },
  blockLabel: {
    letterSpacing: 0.8,
    marginBottom: 1,
  },
  invoiceRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  paymentLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  grandBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 2,
  },
  demoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginTop: 4,
  },
});
