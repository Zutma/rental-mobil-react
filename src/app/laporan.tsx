import * as Clipboard from "expo-clipboard";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { addMonths, startOfMonth } from "@/domain/date";
import { formatDateShort, formatMonthYear, formatRupiah } from "@/domain/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/domain/labels";
import { buildReport, buildReportText } from "@/domain/reports";
import { useApp } from "@/store/AppProvider";

function ReportContent() {
  const {
    business,
    businessCars,
    businessBookings,
    businessCustomers,
    businessPayments,
    limits,
  } = useApp();
  const toast = useToast();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [paywallOpen, setPaywallOpen] = useState(false);

  const currentMonth = startOfMonth(new Date());
  const nextMonth = addMonths(month, 1);
  const canNext = nextMonth.getTime() <= currentMonth.getTime();

  const start = month;
  const endExclusive = nextMonth;

  const report = useMemo(
    () =>
      buildReport({
        cars: businessCars,
        bookings: businessBookings,
        payments: businessPayments,
        start,
        endExclusive,
      }),
    [businessBookings, businessCars, businessPayments, endExclusive, start],
  );

  const copyReport = async () => {
    if (!limits.fullReports) {
      setPaywallOpen(true);
      return;
    }
    const text = buildReportText(
      formatMonthYear(month),
      report,
      formatRupiah,
      businessCustomers,
      businessBookings.map((b) => ({
        id: b.id,
        code: b.code,
        customerId: b.customerId,
      })),
      business?.name ?? "RentalKu",
    );
    await Clipboard.setStringAsync(text);
    toast.show("Teks laporan disalin.");
  };

  return (
    <Screen
      footer={
        limits.fullReports ? (
          <Button
            label="Salin Laporan"
            size="lg"
            icon="copy-outline"
            onPress={copyReport}
          />
        ) : (
          <Button
            label="Ekspor Laporan"
            variant="secondary"
            size="lg"
            icon="lock-closed-outline"
            onPress={() => setPaywallOpen(true)}
          />
        )
      }
      contentStyle={{ gap: 16 }}
    >
      <AppHeader
        title="Laporan"
        subtitle="Ringkasan bulanan bisnis"
      />

      <Card style={styles.monthRow}>
        <IconButton
          icon="chevron-back"
          onPress={() => setMonth(addMonths(month, -1))}
          accessibilityLabel="Bulan sebelumnya"
        />
        <AppText variant="title">{formatMonthYear(month)}</AppText>
        <IconButton
          icon="chevron-forward"
          onPress={() => canNext && setMonth(nextMonth)}
          disabled={!canNext}
          accessibilityLabel="Bulan berikutnya"
        />
      </Card>

      <View style={styles.statGrid}>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Pendapatan
          </AppText>
          <AppText variant="h2" color={colors.primaryDark}>
            {formatRupiah(report.revenue)}
          </AppText>
          <AppText variant="tiny" color={colors.subtle}>
            Pembayaran masuk − pengembalian dana
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Booking selesai
          </AppText>
          <AppText variant="h2">{report.completedBookings}</AppText>
          <AppText variant="tiny" color={colors.subtle}>
            dari {report.totalBookings} booking
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Piutang
          </AppText>
          <AppText variant="h2">{formatRupiah(report.receivables)}</AppText>
          <AppText variant="tiny" color={colors.subtle}>
            Sisa tagihan booking aktif/selesai
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Utilisasi armada
          </AppText>
          <AppText variant="h2">{report.utilizationPercent}%</AppText>
          <AppText variant="tiny" color={colors.subtle}>
            Hari tersewa / hari tersedia
          </AppText>
        </Card>
      </View>

      {limits.fullReports ? (
        <>
          <Card style={{ gap: 12 }}>
            <AppText variant="h3">Mobil Terlaris</AppText>
            {report.topCars.length === 0 ? (
              <AppText variant="small" color={colors.muted}>
                Belum ada data booking pada periode ini.
              </AppText>
            ) : (
              report.topCars.map((car, index) => (
                <View key={car.carId} style={styles.listRow}>
                  <View style={styles.rankBadge}>
                    <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                      {index + 1}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="title">
                      {car.label} ({car.plate})
                    </AppText>
                    <AppText variant="caption" color={colors.muted}>
                      {car.bookings} booking
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong">{formatRupiah(car.revenue)}</AppText>
                </View>
              ))
            )}
          </Card>

          <Card style={{ gap: 12 }}>
            <AppText variant="h3">Transaksi Terbaru</AppText>
            {report.recentPayments.length === 0 ? (
              <AppText variant="small" color={colors.muted}>
                Belum ada transaksi pada periode ini.
              </AppText>
            ) : (
              report.recentPayments.map((payment) => {
                const refund = payment.type === "refund";
                const booking = businessBookings.find((b) => b.id === payment.bookingId);
                const customer = booking
                  ? businessCustomers.find((c) => c.id === booking.customerId)
                  : undefined;
                return (
                  <View key={payment.id} style={styles.listRow}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <AppText variant="smallStrong">
                        {PAYMENT_TYPE_LABEL[payment.type]} ·{" "}
                        {PAYMENT_METHOD_LABEL[payment.method]}
                      </AppText>
                      <AppText variant="caption" color={colors.muted}>
                        {formatDateShort(payment.date)}
                        {booking ? ` · ${booking.code}` : ""}
                        {customer ? ` · ${customer.name}` : ""}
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
        </>
      ) : (
        <>
          <Card style={{ gap: 12 }}>
            <View style={styles.lockedHeader}>
              <IconBox name="lock-closed-outline" size={40} iconSize={20} />
              <View style={{ flex: 1 }}>
                <AppText variant="h3">Rincian & ekspor teks</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Tersedia di paket Pro
                </AppText>
              </View>
            </View>
            <AppText variant="small" color={colors.muted}>
              Paket Free menampilkan ringkasan bulanan. Upgrade ke Pro untuk melihat rincian per
              mobil, transaksi terbaru, dan ekspor teks laporan.
            </AppText>
            <Button
              label="Buka dengan Pro"
              variant="secondary"
              icon="sparkles-outline"
              onPress={() => setPaywallOpen(true)}
            />
          </Card>
          <InfoBanner
            tone="neutral"
            icon="information-circle-outline"
            message="Aktifkan paket Pro di menu Langganan untuk membuka laporan lengkap."
          />
        </>
      )}

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title="Laporan Lengkap dengan Pro"
        message="Paket Free hanya menampilkan ringkasan. Upgrade ke Pro untuk rincian lengkap dan ekspor teks laporan."
        lockedFeature="Laporan rincian + ekspor teks"
      />
    </Screen>
  );
}

export default function LaporanScreen() {
  return (
    <OwnerGate title="Laporan">
      <ReportContent />
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statCard: {
    flexBasis: "47%",
    flexGrow: 1,
    gap: 3,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  lockedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
