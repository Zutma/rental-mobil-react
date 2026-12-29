import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { CarPhoto } from "@/components/CarPhoto";
import { PhotoStrip } from "@/components/PhotoStrip";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import {
  Badge,
  BookingStatus as BookingStatusBadge,
  PaymentStatus as PaymentStatusBadge,
  StatusPill,
} from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card, Divider } from "@/components/ui/Card";
import { EmptyInline, EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Input } from "@/components/ui/Input";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { bookingTotals, paymentStatusFor } from "@/domain/booking";
import { formatDateRange, formatDateTime, formatPhone, formatRupiah, whatsappLink } from "@/domain/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/domain/labels";
import type { Payment } from "@/domain/types";
import { useApp } from "@/store/AppProvider";
import { bookingCar, bookingCustomer } from "@/features/bookings/helpers";
import { PaymentSheet } from "@/features/bookings/PaymentSheet";

interface TimelineStep {
  key: string;
  title: string;
  subtitle: string;
  done: boolean;
  current?: boolean;
  tone?: "danger" | "warning";
}

export default function BookingDetailScreen() {
  const { id, baru } = useLocalSearchParams<{ id: string; baru?: string }>();
  const {
    business,
    businessBookings,
    businessCars,
    businessCustomers,
    businessPayments,
    businessUsers,
    cancelBooking,
  } = useApp();
  const toast = useToast();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelTouched, setCancelTouched] = useState(false);

  const booking = businessBookings.find((b) => b.id === id);

  const payments = useMemo(() => {
    if (!booking) return [];
    return businessPayments
      .filter((p) => p.bookingId === booking.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [booking, businessPayments]);

  if (!booking) {
    return (
      <Screen>
        <AppHeader title="Detail Booking" />
        <EmptyState
          icon="calendar-outline"
          title="Booking tidak ditemukan"
          description="Data booking tidak tersedia atau bukan milik bisnis Anda."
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
  const creator = businessUsers.find((u) => u.id === booking.createdBy);

  const canCancel = booking.status === "menunggu_bayar" || booking.status === "akan_datang";
  const canPay = booking.status !== "batal";
  const depositHeld = Math.max(
    0,
    totals.depositPaid - totals.depositUsed - totals.depositReturned,
  );

  const cancelRefund = Math.max(
    0,
    payments
      .filter((p) => p.type !== "refund")
      .reduce((sum, p) => sum + p.amount, 0) -
      payments.filter((p) => p.type === "refund").reduce((sum, p) => sum + p.amount, 0),
  );

  const openWhatsApp = () => {
    if (!customer) return;
    const message = `Halo ${customer.name}, berikut detail booking ${booking.code} di ${business?.name ?? "RentalKu"}:\n${car ? `${car.brand} ${car.model} (${car.plate})` : "Mobil"}\n${formatDateRange(booking.startAt, booking.endAt)}\nTotal ${formatRupiah(totals.billDue)}${totals.remaining > 0 ? `, sisa ${formatRupiah(totals.remaining)}` : ", sudah lunas"}.\nTerima kasih.`;
    void Linking.openURL(whatsappLink(customer.phone, message)).catch(() =>
      toast.show("WhatsApp tidak dapat dibuka di perangkat ini.", "error"),
    );
  };

  const confirmCancel = () => {
    setCancelTouched(true);
    if (cancelReason.trim().length < 3) return;
    const result = cancelBooking(booking.id, cancelReason);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal membatalkan booking.", "error");
      return;
    }
    setCancelOpen(false);
    setCancelReason("");
    setCancelTouched(false);
    toast.show(
      cancelRefund > 0
        ? `Booking dibatalkan. Refund ${formatRupiah(cancelRefund)} tercatat.`
        : "Booking dibatalkan.",
    );
  };

  const timeline: TimelineStep[] = [];
  timeline.push({
    key: "created",
    title: "Booking dibuat",
    subtitle: `${formatDateTime(booking.createdAt)}${creator ? ` · oleh ${creator.name}` : ""}`,
    done: true,
  });
  if (booking.status === "batal") {
    timeline.push({
      key: "payment",
      title: totals.billPaid > 0 || totals.depositPaid > 0 ? "Pembayaran diterima" : "Tidak ada pembayaran",
      subtitle:
        totals.billPaid > 0 || totals.depositPaid > 0
          ? `${formatRupiah(totals.billPaid + totals.depositPaid)} diterima sebelum pembatalan${totals.refunds > 0 ? `, refund ${formatRupiah(totals.refunds)}` : ""}`
          : "Booking dibatalkan sebelum ada pembayaran",
      done: totals.billPaid > 0 || totals.depositPaid > 0,
    });
    timeline.push({
      key: "cancelled",
      title: "Booking dibatalkan",
      subtitle: `${booking.cancelledAt ? formatDateTime(booking.cancelledAt) : "-"}${booking.cancelReason ? ` · ${booking.cancelReason}` : ""}`,
      done: true,
      tone: "danger",
    });
  } else {
    const hasPaid = totals.billPaid > 0;
    const paymentDone = booking.status !== "menunggu_bayar" || hasPaid;
    timeline.push({
      key: "payment",
      title:
        booking.status === "menunggu_bayar" && !hasPaid
          ? "Menunggu pembayaran"
          : hasPaid
            ? "Pembayaran diterima"
            : "Belum ada pembayaran",
      subtitle: hasPaid
        ? `${formatRupiah(totals.billPaid)} dibayar${totals.remaining > 0 ? ` · sisa ${formatRupiah(totals.remaining)}` : " · lunas"}`
        : "Catat DP atau pelunasan untuk melanjutkan",
      done: paymentDone,
      current: booking.status === "menunggu_bayar" && !hasPaid,
    });
    timeline.push({
      key: "checkout",
      title: "Check-out mobil",
      subtitle: booking.checkout
        ? `${formatDateTime(booking.checkout.at)} · odometer ${booking.checkout.odometer.toLocaleString("id-ID")} km · diserahkan ke ${booking.checkout.signedBy}`
        : booking.status === "akan_datang"
          ? "Siap diserahkan ke pelanggan"
          : "Menunggu pembayaran / jadwal",
      done: Boolean(booking.checkout),
      current: booking.status === "akan_datang",
    });
    timeline.push({
      key: "checkin",
      title: "Check-in & selesai",
      subtitle: booking.checkin
        ? `${formatDateTime(booking.checkin.at)} · odometer ${booking.checkin.odometer.toLocaleString("id-ID")} km`
        : booking.status === "sedang_berjalan"
          ? `Jadwal kembali ${formatDateTime(booking.endAt)}`
          : "Menunggu mobil dikembalikan",
      done: Boolean(booking.checkin),
      current: booking.status === "sedang_berjalan",
    });
    if (booking.status === "selesai" && totals.remaining > 0) {
      timeline.push({
        key: "settle",
        title: "Pelunasan biaya akhir",
        subtitle: `Sisa ${formatRupiah(totals.remaining)} belum dibayar`,
        done: false,
        current: true,
      });
    }
  }

  // Determine footer CTA
  let footer: React.ReactNode = undefined;
  if (booking.status === "menunggu_bayar") {
    footer = (
      <Button
        label="Catat Pembayaran"
        icon="wallet-outline"
        size="lg"
        onPress={() => setPaymentOpen(true)}
      />
    );
  } else if (booking.status === "akan_datang") {
    footer = (
      <Button
        label="Check-out Mobil"
        icon="log-out-outline"
        size="lg"
        onPress={() => router.push(`/checkout/${booking.id}`)}
      />
    );
  } else if (booking.status === "sedang_berjalan") {
    footer = (
      <Button
        label="Check-in Mobil"
        icon="log-in-outline"
        size="lg"
        onPress={() => router.push(`/checkin/${booking.id}`)}
      />
    );
  } else if (booking.status === "selesai") {
    footer =
      totals.remaining > 0 ? (
        <Button
          label={`Catat Pelunasan · ${formatRupiah(totals.remaining)}`}
          icon="wallet-outline"
          size="lg"
          onPress={() => setPaymentOpen(true)}
        />
      ) : (
        <Button
          label="Lihat Invoice"
          icon="receipt-outline"
          size="lg"
          onPress={() => router.push(`/invoice/${booking.id}`)}
        />
      );
  } else if (booking.status === "batal") {
    footer = (
      <Button
        label="Lihat Invoice"
        icon="receipt-outline"
        variant="outline"
        size="lg"
        onPress={() => router.push(`/invoice/${booking.id}`)}
      />
    );
  }

  const additionalRows: { label: string; value: number }[] = booking.checkin
    ? [
        { label: "Denda keterlambatan", value: booking.checkin.lateFee },
        { label: `Km lebih (${booking.checkin.extraKm.toLocaleString("id-ID")} km)`, value: booking.checkin.extraKmFee },
        { label: "Biaya BBM", value: booking.checkin.fuelFee },
        { label: "Biaya kerusakan", value: booking.checkin.damageFee },
      ].filter((r) => r.value > 0)
    : [];

  return (
    <Screen footer={footer}>
      <AppHeader
        title="Detail Booking"
        subtitle={booking.code}
        right={
          <Button
            label="Invoice"
            icon="receipt-outline"
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={() => router.push(`/invoice/${booking.id}`)}
          />
        }
      />

      {baru === "1" ? (
        <InfoBanner
          tone="success"
          icon="checkmark-circle-outline"
          title="Booking berhasil dibuat"
          message={
            booking.status === "menunggu_bayar"
              ? `Kode ${booking.code} tercatat dengan status Menunggu Bayar. Catat pembayaran sebelum check-out.`
              : `Kode ${booking.code} siap. Lanjutkan check-out saat pelanggan mengambil mobil.`
          }
        />
      ) : null}

      {booking.status === "batal" ? (
        <InfoBanner
          tone="danger"
          icon="close-circle-outline"
          title="Booking dibatalkan"
          message={`${booking.cancelledAt ? formatDateTime(booking.cancelledAt) : ""}${booking.cancelReason ? ` · Alasan: ${booking.cancelReason}` : ""}${totals.refunds > 0 ? ` · Refund tercatat ${formatRupiah(totals.refunds)}.` : totals.billPaid > 0 ? ` · Refund otomatis ${formatRupiah(totals.billPaid + depositHeld)}.` : ""}`}
        />
      ) : null}

      {/* ---------- Ringkasan ---------- */}
      <Card style={{ gap: 12 }}>
        <View style={styles.topRow}>
          <View style={styles.codePill}>
            <AppText variant="tiny" weight="bold" color={colors.muted}>
              {booking.code}
            </AppText>
          </View>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <BookingStatusBadge status={booking.status} />
            <PaymentStatusBadge status={payStatus} />
          </View>
        </View>

        {car ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
            <CarPhoto
              car={car}
              height={64}
              rounded={radius.md}
              style={{ width: 84 }}
              contentFit={car.photoKey ? "cover" : "contain"}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h3" numberOfLines={1}>
                {car.brand} {car.model}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {car.plate} · {car.transmission} · {car.seats} kursi
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {formatDateRange(booking.startAt, booking.endAt)} · {booking.durationDays} hari
              </AppText>
            </View>
          </View>
        ) : (
          <InfoBanner
            tone="warning"
            message="Mobil untuk booking ini sudah tidak ada di armada. Data booking tetap tersimpan."
          />
        )}

        <View style={styles.totalBox}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" color={colors.muted}>
              {booking.checkin ? "Total akhir (termasuk biaya tambahan)" : "Total tagihan"}
            </AppText>
            <AppText variant="h2" color={colors.primaryDark}>
              {formatRupiah(totals.billDue)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              Dibayar {formatRupiah(totals.billPaid)}
              {totals.remaining > 0
                ? ` · sisa ${formatRupiah(totals.remaining)}`
                : totals.billDue > 0
                  ? " · lunas"
                  : ""}
            </AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            {totals.remaining > 0 && booking.status !== "batal" ? (
              <>
                <AppText variant="caption" color={colors.muted}>
                  Sisa tagihan
                </AppText>
                <AppText variant="h3" color={colors.warning}>
                  {formatRupiah(totals.remaining)}
                </AppText>
              </>
            ) : booking.status !== "batal" ? (
              <StatusPill label="Tidak ada tunggakan" bg={colors.successBg} fg={colors.success} size="sm" />
            ) : null}
          </View>
        </View>
      </Card>

      {/* ---------- Aksi cepat ---------- */}
      {booking.status !== "batal" ? (
        <View>
          <SectionTitle title="Aksi" />
          <View style={styles.actionsGrid}>
            {booking.status === "menunggu_bayar" ? (
              <ActionTile
                icon="wallet-outline"
                label="Catat Pembayaran"
                tone="primary"
                onPress={() => setPaymentOpen(true)}
              />
            ) : null}
            {booking.status === "akan_datang" ? (
              <ActionTile
                icon="log-out-outline"
                label="Check-out Mobil"
                tone="primary"
                onPress={() => router.push(`/checkout/${booking.id}`)}
              />
            ) : null}
            {booking.status === "sedang_berjalan" ? (
              <ActionTile
                icon="log-in-outline"
                label="Check-in Mobil"
                tone="primary"
                onPress={() => router.push(`/checkin/${booking.id}`)}
              />
            ) : null}
            {canPay && booking.status !== "menunggu_bayar" ? (
              <ActionTile
                icon="cash-outline"
                label="Catat Pembayaran"
                tone="neutral"
                onPress={() => setPaymentOpen(true)}
              />
            ) : null}
            <ActionTile
              icon="receipt-outline"
              label="Lihat Invoice"
              tone="neutral"
              onPress={() => router.push(`/invoice/${booking.id}`)}
            />
            {customer ? (
              <ActionTile
                icon="logo-whatsapp"
                label="Kirim WhatsApp"
                tone="success"
                onPress={openWhatsApp}
              />
            ) : null}
            {canCancel ? (
              <ActionTile
                icon="close-circle-outline"
                label="Batalkan Booking"
                tone="danger"
                onPress={() => {
                  setCancelReason("");
                  setCancelTouched(false);
                  setCancelOpen(true);
                }}
              />
            ) : null}
          </View>
        </View>
      ) : null}

      {/* ---------- Timeline ---------- */}
      <Card style={{ gap: 12 }}>
        <View style={styles.cardHead}>
          <IconBox name="git-branch-outline" size={32} iconSize={17} />
          <AppText variant="h3">Status perjalanan booking</AppText>
        </View>
        <View>
          {timeline.map((step, index) => (
            <View key={step.key} style={styles.tlRow}>
              <View style={styles.tlLeft}>
                <View
                  style={[
                    styles.tlDot,
                    {
                      backgroundColor:
                        step.tone === "danger"
                          ? colors.danger
                          : step.done
                            ? colors.success
                            : step.current
                              ? colors.primary
                              : colors.surface,
                      borderColor:
                        step.tone === "danger"
                          ? colors.danger
                          : step.done
                            ? colors.success
                            : step.current
                              ? colors.primary
                              : colors.borderStrong,
                    },
                  ]}
                >
                  {step.done && step.tone !== "danger" ? (
                    <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                  ) : step.tone === "danger" ? (
                    <Ionicons name="close" size={11} color="#FFFFFF" />
                  ) : null}
                </View>
                {index < timeline.length - 1 ? (
                  <View
                    style={[
                      styles.tlLine,
                      { backgroundColor: step.done && step.tone !== "danger" ? colors.success : colors.border },
                    ]}
                  />
                ) : null}
              </View>
              <View style={[styles.tlBody, index === timeline.length - 1 ? null : { paddingBottom: 12 }]}>
                <AppText
                  variant="smallStrong"
                  color={step.current ? colors.primaryDark : colors.text}
                >
                  {step.title}
                </AppText>
                <AppText variant="caption" color={colors.muted}>
                  {step.subtitle}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </Card>

      {/* ---------- Pelanggan ---------- */}
      <View>
        <SectionTitle
          title="Pelanggan"
          action={customer ? "Lihat profil" : undefined}
          onAction={customer ? () => router.push(`/pelanggan/${customer.id}`) : undefined}
        />
        <Card style={{ gap: 10 }}>
          {customer ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
                <Avatar name={customer.name} size={44} tone={customer.isBlacklisted ? "neutral" : "tint"} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="title" numberOfLines={1}>
                    {customer.name}
                  </AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {formatPhone(customer.phone)}
                  </AppText>
                </View>
                {customer.isBlacklisted ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
                {customer.simNumber ? (
                  <StatusPill label="SIM terdata" bg={colors.successBg} fg={colors.success} size="sm" />
                ) : null}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button
                  label="WhatsApp"
                  icon="logo-whatsapp"
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={openWhatsApp}
                />
                <Button
                  label="Profil"
                  icon="person-outline"
                  variant="outline"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => router.push(`/pelanggan/${customer.id}`)}
                />
              </View>
            </>
          ) : (
            <EmptyInline text="Data pelanggan sudah tidak tersedia." />
          )}
        </Card>
      </View>

      {/* ---------- Mobil & jadwal ---------- */}
      <View>
        <SectionTitle
          title="Mobil & jadwal"
          action={car ? "Lihat mobil" : undefined}
          onAction={car ? () => router.push(`/kendaraan/${car.id}`) : undefined}
        />
        <Card style={{ gap: 10 }}>
          <DetailRow icon="calendar-outline" label="Tanggal ambil" value={formatDateTime(booking.startAt)} />
          <DetailRow icon="calendar-outline" label="Tanggal kembali" value={formatDateTime(booking.endAt)} />
          <DetailRow icon="time-outline" label="Durasi sewa" value={`${booking.durationDays} hari`} />
          <DetailRow
            icon="location-outline"
            label="Lokasi ambil / kembali"
            value={booking.pickupLocation || business?.address || "-"}
          />
          <DetailRow
            icon="car-outline"
            label="Antar-jemput mobil"
            value={
              booking.addonDelivery
                ? `Ya · ${formatRupiah(booking.addonFee)}`
                : "Tidak"
            }
          />
          {car ? (
            <DetailRow
              icon="speedometer-outline"
              label="Harga sewa"
              value={`${formatRupiah(booking.pricePerDay)}/hari`}
            />
          ) : null}
          {booking.notes ? (
            <View style={styles.noteBox}>
              <Ionicons name="document-text-outline" size={15} color={colors.muted} />
              <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                {booking.notes}
              </AppText>
            </View>
          ) : null}
          {car ? (
            <Button
              label="Lihat Lokasi Mobil di Peta"
              icon="map-outline"
              variant="outline"
              size="sm"
              onPress={() => router.push(`/peta/${car.id}`)}
            />
          ) : null}
        </Card>
      </View>

      {/* ---------- Rincian biaya ---------- */}
      <View>
        <SectionTitle title="Rincian biaya" />
        <Card style={{ gap: 8 }}>
          <CostRow
            label={`Sewa ${booking.durationDays} hari × ${formatRupiah(booking.pricePerDay)}`}
            value={formatRupiah(booking.rentalSubtotal)}
          />
          <CostRow
            label="Antar-jemput mobil"
            value={booking.addonDelivery ? formatRupiah(booking.addonFee) : "Tidak dipilih"}
            muted={!booking.addonDelivery}
          />
          {additionalRows.map((row) => (
            <CostRow key={row.label} label={row.label} value={formatRupiah(row.value)} />
          ))}
          <Divider />
          <CostRow
            label={booking.checkin ? "Total tagihan akhir" : "Total tagihan"}
            value={formatRupiah(totals.billDue)}
            strong
          />
          <CostRow
            label="Telah dibayar"
            value={formatRupiah(totals.billPaid)}
            valueColor={totals.billPaid > 0 ? colors.success : colors.muted}
          />
          <CostRow
            label="Sisa tagihan"
            value={formatRupiah(totals.remaining)}
            strong
            valueColor={totals.remaining > 0 ? colors.warning : colors.success}
          />
          <View style={styles.depositSummary}>
            <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
              Deposit jaminan
            </AppText>
            <AppText variant="smallStrong">
              {formatRupiah(totals.depositPaid)} diterima
              {booking.checkin
                ? ` · ${formatRupiah(totals.depositUsed)} dipakai · ${formatRupiah(totals.depositReturned)} dikembalikan`
                : totals.depositPaid > 0
                  ? ` · ${formatRupiah(depositHeld)} ditahan`
                  : ""}
            </AppText>
          </View>
          {booking.checkin ? (
            <AppText variant="caption" color={colors.muted}>
              Biaya tambahan check-in {formatRupiah(booking.checkin.totalAdditional)} ditutup dari
              deposit lebih dulu; bila kurang menjadi sisa tagihan.
            </AppText>
          ) : null}
          {booking.initialOption ? (
            <AppText variant="caption" color={colors.subtle}>
              Opsi awal: {booking.initialOption === "lunas" ? "Lunas" : booking.initialOption === "dp" ? "DP 50%" : "Bayar nanti"}
              {booking.initialPaymentMethod
                ? ` · ${PAYMENT_METHOD_LABEL[booking.initialPaymentMethod]}`
                : ""}
            </AppText>
          ) : null}
        </Card>
      </View>

      {/* ---------- Check-out record ---------- */}
      {booking.checkout ? (
        <View>
          <SectionTitle title="Berita acara check-out" />
          <Card style={{ gap: 10 }}>
            <View style={styles.recordHead}>
              <IconBox name="log-out-outline" size={34} iconSize={18} tone="info" />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">Mobil diserahkan</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {formatDateTime(booking.checkout.at)}
                </AppText>
              </View>
              <StatusPill
                label={`${booking.checkout.fuelPercent}% BBM`}
                bg={colors.surfaceWarm}
                fg={colors.muted}
                size="sm"
              />
            </View>
            <DetailRow
              icon="speedometer-outline"
              label="Odometer awal"
              value={`${booking.checkout.odometer.toLocaleString("id-ID")} km`}
            />
            <DetailRow icon="create-outline" label="Ditandatangani oleh" value={booking.checkout.signedBy} />
            <View style={styles.checkRow}>
              {(
                [
                  ["stnk", "STNK"],
                  ["kunci", "Kunci"],
                  ["banSerep", "Ban serep"],
                  ["dongkrak", "Dongkrak"],
                  ["toolkit", "Toolkit"],
                ] as const
              ).map(([key, label]) => (
                <View
                  key={key}
                  style={[
                    styles.checkPill,
                    booking.checkout?.checklist[key]
                      ? { backgroundColor: colors.successBg }
                      : { backgroundColor: colors.dangerBg },
                  ]}
                >
                  <Ionicons
                    name={booking.checkout?.checklist[key] ? "checkmark-circle" : "close-circle"}
                    size={13}
                    color={booking.checkout?.checklist[key] ? colors.success : colors.danger}
                  />
                  <AppText variant="tiny" weight="semibold" color={colors.text}>
                    {label}
                  </AppText>
                </View>
              ))}
            </View>
            {booking.checkout.photos.length > 0 ? (
              <View style={{ gap: 6 }}>
                <AppText variant="caption" color={colors.muted}>
                  Foto kondisi saat diserahkan ({booking.checkout.photos.length})
                </AppText>
                <PhotoStrip photos={booking.checkout.photos} />
              </View>
            ) : null}
            {booking.checkout.notes ? (
              <View style={styles.noteBox}>
                <Ionicons name="document-text-outline" size={15} color={colors.muted} />
                <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                  {booking.checkout.notes}
                </AppText>
              </View>
            ) : null}
          </Card>
        </View>
      ) : null}

      {/* ---------- Check-in record ---------- */}
      {booking.checkin ? (
        <View>
          <SectionTitle title="Berita acara check-in" />
          <Card style={{ gap: 10 }}>
            <View style={styles.recordHead}>
              <IconBox name="log-in-outline" size={34} iconSize={18} tone="success" />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">Mobil dikembalikan</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {formatDateTime(booking.checkin.at)}
                </AppText>
              </View>
              <StatusPill
                label={`${booking.checkin.fuelPercent}% BBM`}
                bg={colors.surfaceWarm}
                fg={colors.muted}
                size="sm"
              />
            </View>
            <DetailRow
              icon="speedometer-outline"
              label="Odometer akhir"
              value={`${booking.checkin.odometer.toLocaleString("id-ID")} km${
                booking.checkout
                  ? ` (+${(booking.checkin.odometer - booking.checkout.odometer).toLocaleString("id-ID")} km)`
                  : ""
              }`}
            />
            <Divider />
            <CostRow
              label={`Denda telat${booking.checkin.lateHours > 0 ? ` (${booking.checkin.lateHours.toFixed(1)} jam)` : ""}`}
              value={formatRupiah(booking.checkin.lateFee)}
              muted={booking.checkin.lateFee === 0}
            />
            <CostRow
              label={`Km lebih (${booking.checkin.extraKm.toLocaleString("id-ID")} km × Rp1.500)`}
              value={formatRupiah(booking.checkin.extraKmFee)}
              muted={booking.checkin.extraKmFee === 0}
            />
            <CostRow
              label="Biaya BBM"
              value={formatRupiah(booking.checkin.fuelFee)}
              muted={booking.checkin.fuelFee === 0}
            />
            <CostRow
              label="Biaya kerusakan"
              value={formatRupiah(booking.checkin.damageFee)}
              muted={booking.checkin.damageFee === 0}
            />
            <View style={styles.depositSummary}>
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                Total biaya tambahan
              </AppText>
              <AppText variant="bodyStrong">{formatRupiah(booking.checkin.totalAdditional)}</AppText>
            </View>
            <View style={styles.depositSummary}>
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                Deposit ditahan
              </AppText>
              <AppText variant="smallStrong">{formatRupiah(booking.checkin.depositHeld)}</AppText>
            </View>
            <View style={styles.depositSummary}>
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                Deposit dipakai untuk biaya
              </AppText>
              <AppText variant="smallStrong" color={colors.info}>
                -{formatRupiah(booking.checkin.depositUsed)}
              </AppText>
            </View>
            <View style={[styles.depositSummary, { backgroundColor: colors.successBg }]}>
              <AppText variant="smallStrong" color={colors.success} style={{ flex: 1 }}>
                Deposit dikembalikan ke pelanggan
              </AppText>
              <AppText variant="bodyStrong" color={colors.success}>
                {formatRupiah(booking.checkin.depositReturned)}
              </AppText>
            </View>
            {booking.checkin.photos.length > 0 ? (
              <View style={{ gap: 6 }}>
                <AppText variant="caption" color={colors.muted}>
                  Foto kondisi saat dikembalikan ({booking.checkin.photos.length})
                </AppText>
                <PhotoStrip photos={booking.checkin.photos} />
              </View>
            ) : null}
            {booking.checkin.notes ? (
              <View style={styles.noteBox}>
                <Ionicons name="document-text-outline" size={15} color={colors.muted} />
                <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
                  {booking.checkin.notes}
                </AppText>
              </View>
            ) : null}
          </Card>
        </View>
      ) : null}

      {/* ---------- Riwayat pembayaran ---------- */}
      <View>
        <SectionTitle
          title="Riwayat pembayaran"
          action={booking.status !== "batal" ? "Catat" : undefined}
          onAction={booking.status !== "batal" ? () => setPaymentOpen(true) : undefined}
        />
        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          {payments.length === 0 ? (
            <EmptyInline text="Belum ada pembayaran tercatat untuk booking ini." />
          ) : (
            payments.map((payment, index) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                last={index === payments.length - 1}
              />
            ))
          )}
        </Card>
        {totals.depositPaid > 0 && !booking.checkin && booking.status !== "batal" ? (
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 8, paddingHorizontal: 4 }}>
            Deposit {formatRupiah(depositHeld)} ditahan dan belum dihitung sebagai pendapatan. Deposit
            akan dipakai untuk biaya tambahan saat check-in, sisanya dikembalikan.
          </AppText>
        ) : null}
      </View>

      {booking.status === "akan_datang" && totals.remaining > 0 ? (
        <InfoBanner
          tone="warning"
          icon="alert-circle-outline"
          title={`Masih ada sisa tagihan ${formatRupiah(totals.remaining)}`}
          message="Anda tetap dapat melakukan check-out, tetapi disarankan mencatat pelunasan terlebih dahulu."
          right={
            <Pressable
              onPress={() => setPaymentOpen(true)}
              accessibilityRole="button"
              style={styles.bannerLink}
            >
              <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                Catat
              </AppText>
            </Pressable>
          }
        />
      ) : null}

      <PaymentSheet
        visible={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        booking={booking}
        suggestedDeposit={car?.deposit ?? 0}
      />

      <BottomSheet
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Batalkan Booking"
        subtitle={`${booking.code} · ${car ? `${car.brand} ${car.model}` : "Mobil"}`}
        footer={
          <Button
            label={cancelRefund > 0 ? `Batalkan & Refund ${formatRupiah(cancelRefund)}` : "Batalkan Booking"}
            variant="danger"
            size="lg"
            icon="close-circle-outline"
            onPress={confirmCancel}
          />
        }
      >
        <InfoBanner
          tone="warning"
          icon="alert-circle-outline"
          message={
            booking.status === "akan_datang" && totals.billPaid > 0
              ? "Pembatalan akan mengembalikan seluruh dana yang sudah dibayar (termasuk deposit) sebagai refund."
              : "Booking yang dibatalkan tidak dapat dikembalikan. Mobil kembali tersedia untuk jadwal tersebut."
          }
        />
        <Input
          label="Alasan pembatalan"
          placeholder="Contoh: pelanggan berubah rencana"
          value={cancelReason}
          onChangeText={setCancelReason}
          error={cancelTouched && cancelReason.trim().length < 3 ? "Alasan minimal 3 karakter." : undefined}
          multiline
          required
        />
        {cancelRefund > 0 ? (
          <View style={styles.refundBox}>
            <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
              Refund otomatis dicatat sebesar
            </AppText>
            <AppText variant="bodyStrong" color={colors.danger}>
              {formatRupiah(cancelRefund)}
            </AppText>
          </View>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

function ActionTile({
  icon,
  label,
  tone,
  onPress,
}: {
  icon: IconName;
  label: string;
  tone: "primary" | "neutral" | "danger" | "success";
  onPress: () => void;
}) {
  const bg =
    tone === "primary"
      ? colors.primary
      : tone === "danger"
        ? colors.dangerBg
        : tone === "success"
          ? colors.successBg
          : colors.surface;
  const fg =
    tone === "primary"
      ? colors.text
      : tone === "danger"
        ? colors.danger
        : tone === "success"
          ? colors.success
          : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.actionTile, { backgroundColor: bg }, pressed ? { opacity: 0.8 } : null]}
    >
      <Ionicons name={icon} size={20} color={fg} />
      <AppText variant="caption" weight="semibold" color={fg} align="center" numberOfLines={2}>
        {label}
      </AppText>
    </Pressable>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={colors.muted} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="caption" color={colors.muted}>
          {label}
        </AppText>
        <AppText variant="smallStrong">{value}</AppText>
      </View>
    </View>
  );
}

function CostRow({
  label,
  value,
  strong = false,
  muted = false,
  valueColor,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
  valueColor?: string;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <AppText
        variant={strong ? "bodyStrong" : "small"}
        color={muted ? colors.subtle : strong ? colors.text : colors.muted}
        style={{ flex: 1 }}
      >
        {label}
      </AppText>
      <AppText
        variant={strong ? "bodyStrong" : "small"}
        color={valueColor ?? (muted ? colors.subtle : colors.text)}
      >
        {value}
      </AppText>
    </View>
  );
}

function PaymentRow({ payment, last }: { payment: Payment; last: boolean }) {
  const isRefund = payment.type === "refund";
  const isDeposit = payment.type === "deposit";
  return (
    <View style={[styles.paymentRow, last ? null : styles.rowBorder]}>
      <View
        style={[
          styles.paymentIcon,
          {
            backgroundColor: isRefund ? colors.dangerBg : isDeposit ? colors.infoBg : colors.successBg,
          },
        ]}
      >
        <Ionicons
          name={isRefund ? "arrow-undo-outline" : isDeposit ? "shield-checkmark-outline" : "cash-outline"}
          size={17}
          color={isRefund ? colors.danger : isDeposit ? colors.info : colors.success}
        />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <AppText variant="smallStrong">{PAYMENT_TYPE_LABEL[payment.type]}</AppText>
          <Badge label={PAYMENT_METHOD_LABEL[payment.method]} tone="neutral" size="sm" />
          {payment.isInitial ? <Badge label="Awal" tone="primary" size="sm" /> : null}
        </View>
        <AppText variant="caption" color={colors.muted}>
          {formatDateTime(payment.date)}
          {payment.note ? ` · ${payment.note}` : ""}
        </AppText>
      </View>
      <AppText
        variant="bodyStrong"
        color={isRefund ? colors.danger : isDeposit ? colors.info : colors.success}
      >
        {isRefund ? "-" : "+"}
        {formatRupiah(payment.amount)}
      </AppText>
    </View>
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
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  totalBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    padding: 12,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  actionTile: {
    width: "31.6%",
    minHeight: 78,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  tlRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  tlLeft: {
    width: 20,
    alignItems: "center",
  },
  tlDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  tlLine: {
    width: 2,
    flex: 1,
    marginTop: 2,
  },
  tlBody: {
    flex: 1,
    gap: 2,
    paddingTop: 1,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    padding: 10,
  },
  depositSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.sm + 2,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  recordHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  checkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  checkPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.full,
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
  bannerLink: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  refundBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
