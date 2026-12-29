import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useMemo, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Divider } from "@/components/ui/Card";
import { ChipBar } from "@/components/ui/Chips";
import { EmptyInline } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { addDays, addMonths, startOfMonth } from "@/domain/date";
import {
  formatDateShort,
  formatDateTime,
  formatMonthYear,
  formatRupiah,
} from "@/domain/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/domain/labels";
import { buildReport, buildReportText, customerLabel } from "@/domain/reports";
import type { Payment } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

type Period = "month" | "lastMonth" | "threeMonths" | "year";

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "month", label: "Bulan ini" },
  { value: "lastMonth", label: "Bulan lalu" },
  { value: "threeMonths", label: "3 bulan" },
  { value: "year", label: "Tahun ini" },
];

function resolvePeriod(period: Period, now: Date) {
  const monthStart = startOfMonth(now);
  if (period === "month") {
    return {
      start: monthStart,
      endExclusive: addMonths(monthStart, 1),
      label: formatMonthYear(monthStart),
    };
  }
  if (period === "lastMonth") {
    const start = addMonths(monthStart, -1);
    return {
      start,
      endExclusive: monthStart,
      label: formatMonthYear(start),
    };
  }
  if (period === "threeMonths") {
    const start = addMonths(monthStart, -2);
    return {
      start,
      endExclusive: addMonths(monthStart, 1),
      label: `3 bulan terakhir (${formatMonthYear(start)} – ${formatMonthYear(monthStart)})`,
    };
  }
  const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  const endExclusive = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
  return {
    start,
    endExclusive,
    label: `Tahun ${now.getFullYear()}`,
  };
}

export default function LaporanScreen() {
  const {
    business,
    effectivePlan,
    limits,
    businessCars,
    businessCustomers,
    businessBookings,
    businessPayments,
  } = useApp();
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("month");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const now = useMemo(() => new Date(), []);
  const range = useMemo(() => resolvePeriod(period, now), [period, now]);
  const full = limits.fullReports;

  const summary = useMemo(
    () =>
      buildReport({
        cars: businessCars,
        bookings: businessBookings,
        payments: businessPayments,
        customers: businessCustomers,
        start: range.start,
        endExclusive: range.endExclusive,
        now,
      }),
    [
      businessBookings,
      businessCars,
      businessCustomers,
      businessPayments,
      now,
      range.endExclusive,
      range.start,
    ],
  );

  const reportText = useMemo(
    () =>
      buildReportText(
        range.label,
        summary,
        formatRupiah,
        businessCustomers,
        businessBookings,
        business?.name,
      ),
    [business?.name, businessBookings, businessCustomers, range.label, summary],
  );

  const bookingById = useMemo(
    () => new Map(businessBookings.map((b) => [b.id, b])),
    [businessBookings],
  );

  const planLabel =
    effectivePlan === "trial" ? "Pro Trial" : effectivePlan === "pro" ? "Pro" : "Free";
  const periodEndInclusive = addDays(range.endExclusive, -1);
  const maxTopBookings = Math.max(1, ...summary.topCars.map((c) => c.bookings));
  const activeCarCount = businessCars.filter((c) => c.status !== "arsip").length;

  const openPaywall = () => setPaywallOpen(true);

  const copyReport = async () => {
    if (!full) {
      openPaywall();
      return;
    }
    await Clipboard.setStringAsync(reportText);
    setCopied(true);
    toast.show("Teks laporan disalin.");
    setTimeout(() => setCopied(false), 2000);
  };

  const shareReport = async () => {
    if (!full) {
      openPaywall();
      return;
    }
    try {
      await Share.share({
        title: `Laporan ${business?.name ?? "RentalKu"} — ${range.label}`,
        message: reportText,
      });
    } catch {
      toast.show("Gagal membuka menu bagikan. Salin teks laporan sebagai alternatif.", "error");
    }
  };

  const footer = full ? (
    <View style={{ flexDirection: "row", gap: 9 }}>
      <Button
        label={copied ? "Tersalin" : "Salin"}
        icon={copied ? "checkmark-circle-outline" : "copy-outline"}
        variant="outline"
        size="lg"
        style={{ flex: 1 }}
        onPress={copyReport}
      />
      <Button
        label="Bagikan Laporan"
        icon="share-social-outline"
        size="lg"
        style={{ flex: 1.4 }}
        onPress={shareReport}
      />
    </View>
  ) : (
    <Button
      label="Upgrade ke Pro untuk Laporan Lengkap"
      icon="rocket-outline"
      size="lg"
      onPress={openPaywall}
    />
  );

  return (
    <OwnerGate title="Laporan">
      <Screen footer={footer}>
        <AppHeader
          title="Laporan"
          subtitle={business?.name ?? "Ringkasan performa bisnis"}
          right={
            <Badge
              label={planLabel}
              tone={effectivePlan === "free" ? "neutral" : "primary"}
              size="sm"
            />
          }
        />

        <ChipBar options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />

        <View style={styles.periodStrip}>
          <IconBox name="calendar-outline" size={34} iconSize={17} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="smallStrong">{range.label}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {formatDateShort(range.start)} – {formatDateShort(periodEndInclusive)}
            </AppText>
          </View>
        </View>

        {/* KPI ringkasan (tersedia untuk semua paket) */}
        <View style={styles.kpiRow}>
          <Card style={styles.kpiCard}>
            <View style={styles.kpiHead}>
              <IconBox name="wallet-outline" size={32} iconSize={16} tone="success" />
              <AppText variant="caption" color={colors.muted}>
                Pendapatan
              </AppText>
            </View>
            <AppText variant="h2" color={colors.primaryDark} numberOfLines={1} adjustsFontSizeToFit>
              {formatRupiah(summary.revenue)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              diterima pada periode ini
            </AppText>
          </Card>
          <Card style={styles.kpiCard}>
            <View style={styles.kpiHead}>
              <IconBox name="checkmark-done-outline" size={32} iconSize={16} tone="info" />
              <AppText variant="caption" color={colors.muted}>
                Booking selesai
              </AppText>
            </View>
            <AppText variant="h2">{summary.completedBookings}</AppText>
            <AppText variant="caption" color={colors.muted}>
              dari {summary.totalBookings} booking aktif/berjalan
            </AppText>
          </Card>
        </View>

        <View style={styles.kpiRow}>
          <Card style={styles.kpiCard}>
            <View style={styles.kpiHead}>
              <IconBox name="hourglass-outline" size={32} iconSize={16} tone="warning" />
              <AppText variant="caption" color={colors.muted}>
                Piutang
              </AppText>
            </View>
            <AppText
              variant="h2"
              color={summary.receivables > 0 ? colors.warning : colors.success}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatRupiah(summary.receivables)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              sisa tagihan semua booking berjalan
            </AppText>
          </Card>
          {full ? (
            <Card style={styles.kpiCard}>
              <View style={styles.kpiHead}>
                <IconBox name="car-sport-outline" size={32} iconSize={16} />
                <AppText variant="caption" color={colors.muted}>
                  Utilisasi armada
                </AppText>
              </View>
              <AppText variant="h2">{summary.utilizationPercent}%</AppText>
              <AppText variant="caption" color={colors.muted}>
                dari {activeCarCount} mobil aktif
              </AppText>
            </Card>
          ) : (
            <Card style={styles.kpiCard} onPress={openPaywall} accessibilityLabel="Utilisasi armada, fitur Pro">
              <View style={styles.kpiHead}>
                <IconBox name="lock-closed-outline" size={32} iconSize={16} tone="neutral" />
                <AppText variant="caption" color={colors.muted}>
                  Utilisasi armada
                </AppText>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <AppText variant="h2" color={colors.subtle}>
                  •••
                </AppText>
                <Badge label="Pro" tone="primary" size="sm" />
              </View>
              <AppText variant="caption" color={colors.muted}>
                Ketuk untuk membuka laporan lengkap
              </AppText>
            </Card>
          )}
        </View>

        <InfoBanner
          tone="info"
          icon="information-circle-outline"
          title="Cara pendapatan dihitung"
          message="Pendapatan adalah pembayaran DP dan pelunasan yang masuk pada periode, ditambah deposit yang terpakai untuk biaya tambahan saat check-in, dikurangi refund. Deposit yang masih ditahan tidak dihitung sebagai pendapatan."
        />

        {full ? (
          <>
            {/* Utilisasi */}
            <View>
              <SectionTitle title="Utilisasi armada" />
              <Card style={{ gap: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <IconBox name="car-sport-outline" size={36} iconSize={18} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="title">{summary.utilizationPercent}% terpakai</AppText>
                    <AppText variant="caption" color={colors.muted}>
                      {activeCarCount} mobil aktif · {formatDateShort(range.start)} –{" "}
                      {formatDateShort(periodEndInclusive)}
                    </AppText>
                  </View>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.max(2, summary.utilizationPercent)}%` },
                    ]}
                  />
                </View>
                <AppText variant="caption" color={colors.muted}>
                  Dihitung dari jumlah hari sewa booking aktif dan berjalan dibagi kapasitas armada
                  pada periode terpilih.
                </AppText>
              </Card>
            </View>

            {/* Mobil terlaris */}
            <View>
              <SectionTitle title="Mobil terlaris" action={`${summary.topCars.length} mobil`} />
              <Card style={{ gap: 13 }}>
                {summary.topCars.length === 0 ? (
                  <EmptyInline text="Belum ada booking pada periode ini." />
                ) : (
                  summary.topCars.map((car, index) => (
                    <View key={car.carId} style={{ gap: 6 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <View style={styles.rankCircle}>
                          <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                            {index + 1}
                          </AppText>
                        </View>
                        <View style={{ flex: 1, gap: 1 }}>
                          <AppText variant="smallStrong" numberOfLines={1}>
                            {car.label}
                          </AppText>
                          <AppText variant="caption" color={colors.muted}>
                            {car.plate} · {car.bookings} booking
                          </AppText>
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 1 }}>
                          <AppText variant="smallStrong">{formatRupiah(car.revenue)}</AppText>
                          <AppText variant="caption" color={colors.muted}>
                            total dibayar
                          </AppText>
                        </View>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.round((car.bookings / maxTopBookings) * 100)}%`,
                              backgroundColor: index === 0 ? colors.primary : colors.primaryDark,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))
                )}
              </Card>
            </View>

            {/* Transaksi terbaru */}
            <View>
              <SectionTitle title="Transaksi terbaru" action={`${summary.recentPayments.length} transaksi`} />
              <Card padded={false} style={{ paddingHorizontal: 14 }}>
                {summary.recentPayments.length === 0 ? (
                  <View style={{ paddingVertical: 12 }}>
                    <EmptyInline text="Belum ada pembayaran tercatat pada periode ini." />
                  </View>
                ) : (
                  summary.recentPayments.map((payment, index) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                      bookingCode={payment.bookingId ? bookingById.get(payment.bookingId)?.code : undefined}
                      customerName={
                        payment.bookingId
                          ? (() => {
                              const b = bookingById.get(payment.bookingId);
                              return b ? customerLabel(businessCustomers, b.customerId) : undefined;
                            })()
                          : undefined
                      }
                      last={index === summary.recentPayments.length - 1}
                    />
                  ))
                )}
              </Card>
            </View>

            <InfoBanner
              tone="neutral"
              icon="document-text-outline"
              title="Ekspor laporan"
              message="Gunakan tombol Salin atau Bagikan di bawah untuk mengirim ringkasan teks laporan periode ini ke WhatsApp, catatan, atau dokumen lain."
            />
          </>
        ) : (
          <>
            {/* Ringkasan gratis + terkunci */}
            <View>
              <SectionTitle title="Ringkasan Paket Free" action="Ringkasan" />
              <Card style={{ gap: 11 }}>
                <View style={styles.freeRow}>
                  <IconBox name="pie-chart-outline" size={36} iconSize={18} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText variant="smallStrong">Ringkasan performa tersedia</AppText>
                    <AppText variant="caption" color={colors.muted}>
                      Pendapatan, booking selesai, dan piutang untuk periode {range.label}.
                    </AppText>
                  </View>
                </View>
                <Divider />
                <AppText variant="smallStrong">Laporan lengkap & ekspor dengan Pro</AppText>
                {[
                  "Utilisasi armada dan performa tiap mobil",
                  "Mobil terlaris beserta nilai sewa dibayar",
                  "Riwayat transaksi terbaru dan kode booking",
                  "Ekspor teks laporan & bagikan ke pelanggan atau mitra",
                ].map((item) => (
                  <View key={item} style={styles.lockRow}>
                    <View style={styles.lockIcon}>
                      <Ionicons name="lock-closed" size={13} color={colors.primaryDark} />
                    </View>
                    <AppText variant="small" color={colors.text} style={{ flex: 1 }}>
                      {item}
                    </AppText>
                  </View>
                ))}
                <Button
                  label="Lihat Paket Pro"
                  icon="rocket-outline"
                  onPress={openPaywall}
                />
              </Card>
            </View>

            <InfoBanner
              tone="warning"
              icon="lock-closed-outline"
              title="Paket Free menampilkan ringkasan"
              message="Upgrade ke Pro Rp99.000/bulan (simulasi) untuk membuka laporan lengkap dan ekspor teks. Pro Trial 14 hari juga membuka semua fitur laporan."
              right={
                <Pressable
                  onPress={openPaywall}
                  accessibilityRole="button"
                  accessibilityLabel="Buka paywall laporan Pro"
                  style={styles.bannerLink}
                >
                  <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                    Buka
                  </AppText>
                </Pressable>
              }
            />
          </>
        )}

        <PaywallSheet
          visible={paywallOpen}
          onClose={() => setPaywallOpen(false)}
          title="Laporan Lengkap dengan Pro"
          message="Paket Free hanya menampilkan ringkasan pendapatan, booking selesai, dan piutang. Upgrade ke Pro untuk membuka utilisasi armada, mobil terlaris, transaksi terbaru, serta ekspor laporan."
          lockedFeature="Laporan lengkap + ekspor"
        />
      </Screen>
    </OwnerGate>
  );
}

function PaymentRow({
  payment,
  bookingCode,
  customerName,
  last,
}: {
  payment: Payment;
  bookingCode?: string;
  customerName?: string;
  last: boolean;
}) {
  const isRefund = payment.type === "refund";
  const isDeposit = payment.type === "deposit";
  const icon: IconName = isRefund
    ? "arrow-undo-outline"
    : isDeposit
      ? "shield-checkmark-outline"
      : "cash-outline";
  const bg = isRefund ? colors.dangerBg : isDeposit ? colors.infoBg : colors.successBg;
  const fg = isRefund ? colors.danger : isDeposit ? colors.info : colors.success;
  return (
    <View style={[styles.paymentRow, last ? null : styles.rowBorder]}>
      <View style={[styles.paymentIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={17} color={fg} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <AppText variant="smallStrong">{PAYMENT_TYPE_LABEL[payment.type]}</AppText>
          <Badge label={PAYMENT_METHOD_LABEL[payment.method]} tone="neutral" size="sm" />
        </View>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {formatDateTime(payment.date)}
          {bookingCode ? ` · ${bookingCode}` : ""}
          {customerName ? ` · ${customerName}` : ""}
        </AppText>
      </View>
      <AppText variant="bodyStrong" color={fg}>
        {isRefund ? "-" : "+"}
        {formatRupiah(payment.amount)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  periodStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 11,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    gap: 5,
  },
  kpiHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressTrack: {
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  rankCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  paymentIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  freeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  lockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  lockIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerLink: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
});
