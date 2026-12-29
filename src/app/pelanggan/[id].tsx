import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusPill } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyInline, EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { paymentStatusFor } from "@/domain/booking";
import { formatDateShort, formatPhone, formatRupiah, maskNik, whatsappLink } from "@/domain/format";
import { useApp } from "@/store/AppProvider";
import { bookingCar } from "@/features/bookings/helpers";

export default function PelangganDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    business,
    businessCustomers,
    businessBookings,
    businessCars,
    businessPayments,
    isOwner,
    toggleBlacklist,
  } = useApp();
  const toast = useToast();
  const [showNik, setShowNik] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const now = new Date();

  const customer = businessCustomers.find((c) => c.id === id);

  const bookings = useMemo(() => {
    if (!customer) return [];
    return businessBookings
      .filter((b) => b.customerId === customer.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [businessBookings, customer]);

  if (!customer) {
    return (
      <Screen>
        <AppHeader title="Detail Pelanggan" />
        <EmptyState
          icon="person-outline"
          title="Pelanggan tidak ditemukan"
          description="Data pelanggan tidak tersedia atau bukan milik bisnis Anda."
          actionLabel="Kembali"
          onAction={() => router.replace("/pelanggan")}
        />
      </Screen>
    );
  }

  const activeBookings = bookings.filter((b) =>
    ["menunggu_bayar", "akan_datang", "sedang_berjalan"].includes(b.status),
  );
  const totalValue = bookings
    .filter((b) => b.status !== "batal")
    .reduce((sum, b) => sum + b.totalBill, 0);

  const openWhatsApp = () => {
    const message = `Halo ${customer.name}, ini ${business?.name ?? "RentalKu"}.`;
    void Linking.openURL(whatsappLink(customer.phone, message)).catch(() =>
      toast.show("WhatsApp tidak dapat dibuka di perangkat ini.", "error"),
    );
  };

  const openCall = () => {
    void Linking.openURL(`tel:${customer.phone}`).catch(() =>
      toast.show("Aplikasi telepon tidak tersedia.", "error"),
    );
  };

  const handleToggleBlacklist = () => {
    setConfirmOpen(false);
    const result = toggleBlacklist(customer.id);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengubah status blacklist.", "error");
      return;
    }
    toast.show(
      customer.isBlacklisted
        ? `${customer.name} dihapus dari blacklist.`
        : `${customer.name} ditandai blacklist.`,
    );
  };

  const simDaysLeft = customer.simExpiry
    ? Math.ceil((new Date(customer.simExpiry).getTime() - now.getTime()) / 86400000)
    : null;

  const infoRows: { icon: IconName; label: string; value: string; muted?: boolean }[] = [
    { icon: "mail-outline", label: "Email", value: customer.email ?? "Belum diisi", muted: !customer.email },
    { icon: "location-outline", label: "Alamat", value: customer.address ?? "Belum diisi", muted: !customer.address },
    { icon: "document-text-outline", label: "Catatan", value: customer.notes ?? "Tidak ada catatan", muted: !customer.notes },
  ];

  return (
    <Screen
      footer={
        <Button
          label={
            customer.isBlacklisted
              ? "Pelanggan Blacklist · Tidak Bisa Booking"
              : "Buat Booking untuk Pelanggan Ini"
          }
          icon="calendar-outline"
          size="lg"
          disabled={customer.isBlacklisted}
          onPress={() => router.push(`/booking-baru?customerId=${customer.id}`)}
        />
      }
    >
      <AppHeader
        title="Detail Pelanggan"
        subtitle={customer.name}
        right={
          <Button
            label="Edit"
            icon="create-outline"
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={() => router.push(`/pelanggan/edit/${customer.id}`)}
          />
        }
      />

      {customer.isBlacklisted ? (
        <InfoBanner
          tone="danger"
          icon="ban-outline"
          title="Pelanggan berstatus blacklist"
          message="Pelanggan ini tidak dapat dipilih saat membuat booking baru sampai dihapus dari blacklist."
        />
      ) : null}

      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar name={customer.name} size={56} tone={customer.isBlacklisted ? "neutral" : "tint"} />
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="h2" numberOfLines={2}>
              {customer.name}
            </AppText>
            <AppText variant="small" color={colors.muted}>
              {formatPhone(customer.phone)}
            </AppText>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
              <Badge
                label={activeBookings.length > 0 ? `${activeBookings.length} booking aktif` : "Tidak ada booking aktif"}
                tone={activeBookings.length > 0 ? "info" : "neutral"}
                size="sm"
              />
              {customer.isBlacklisted ? <Badge label="Blacklist" tone="danger" size="sm" /> : null}
            </View>
          </View>
        </View>

        <View style={styles.contactRow}>
          <Pressable
            onPress={openWhatsApp}
            accessibilityRole="button"
            accessibilityLabel={`Chat WhatsApp ${customer.name}`}
            style={({ pressed }) => [styles.contactBtn, styles.waBtn, pressed ? { opacity: 0.8 } : null]}
          >
            <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
            <AppText variant="smallStrong" color="#FFFFFF">
              WhatsApp
            </AppText>
          </Pressable>
          <Pressable
            onPress={openCall}
            accessibilityRole="button"
            accessibilityLabel={`Telepon ${customer.name}`}
            style={({ pressed }) => [styles.contactBtn, styles.callBtn, pressed ? { opacity: 0.8 } : null]}
          >
            <Ionicons name="call-outline" size={17} color={colors.primaryDark} />
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Telepon
            </AppText>
          </Pressable>
        </View>
      </Card>

      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Total booking
          </AppText>
          <AppText variant="h2">{bookings.length}</AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted}>
            Booking aktif
          </AppText>
          <AppText variant="h2" color={activeBookings.length > 0 ? colors.info : colors.text}>
            {activeBookings.length}
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="caption" color={colors.muted} numberOfLines={1}>
            Nilai transaksi
          </AppText>
          <AppText variant="title" color={colors.primaryDark} numberOfLines={1} style={{ fontSize: 15 }}>
            {formatRupiah(totalValue)}
          </AppText>
        </Card>
      </View>

      <Card style={{ gap: 12 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="card-outline" size={34} iconSize={18} />
          <AppText variant="h3">Identitas & dokumen</AppText>
        </View>

        <View style={styles.docRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" color={colors.muted}>
              NIK (KTP)
            </AppText>
            <AppText variant="bodyStrong">
              {customer.nik
                ? showNik
                  ? customer.nik
                  : maskNik(customer.nik)
                : "Belum diisi"}
            </AppText>
          </View>
          {customer.nik ? (
            <Pressable
              onPress={() => setShowNik((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={showNik ? "Sembunyikan NIK" : "Tampilkan NIK"}
              style={styles.eyeBtn}
            >
              <Ionicons name={showNik ? "eye-off-outline" : "eye-outline"} size={15} color={colors.primaryDark} />
              <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                {showNik ? "Sembunyikan" : "Lihat"}
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.divider} />

        <View style={styles.docRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" color={colors.muted}>
              Nomor SIM
            </AppText>
            <AppText variant="bodyStrong">{customer.simNumber ?? "Belum diisi"}</AppText>
            {customer.simExpiry ? (
              <AppText variant="caption" color={colors.muted}>
                Berlaku s.d. {formatDateShort(customer.simExpiry)}
              </AppText>
            ) : null}
          </View>
          {simDaysLeft !== null ? (
            <StatusPill
              label={
                simDaysLeft < 0
                  ? "SIM kedaluwarsa"
                  : simDaysLeft <= 30
                    ? `${simDaysLeft} hari lagi`
                    : "SIM aktif"
              }
              bg={simDaysLeft < 0 ? colors.dangerBg : simDaysLeft <= 30 ? colors.warningBg : colors.successBg}
              fg={simDaysLeft < 0 ? colors.danger : simDaysLeft <= 30 ? colors.warning : colors.success}
              size="sm"
            />
          ) : null}
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={styles.cardTitleRow}>
          <IconBox name="person-circle-outline" size={34} iconSize={18} />
          <AppText variant="h3">Informasi lainnya</AppText>
        </View>
        {infoRows.map((row) => (
          <View key={row.label} style={styles.infoRow}>
            <Ionicons name={row.icon} size={17} color={colors.muted} style={{ marginTop: 1 }} />
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="caption" color={colors.muted}>
                {row.label}
              </AppText>
              <AppText variant="small" color={row.muted ? colors.subtle : colors.text}>
                {row.value}
              </AppText>
            </View>
          </View>
        ))}
        <View style={styles.divider} />
        <AppText variant="caption" color={colors.subtle}>
          Pelanggan sejak {formatDateShort(customer.createdAt)}
        </AppText>
      </Card>

      {isOwner ? (
        <Card style={{ gap: 10 }}>
          <View style={styles.cardTitleRow}>
            <IconBox
              name={customer.isBlacklisted ? "shield-checkmark-outline" : "ban-outline"}
              size={34}
              iconSize={18}
              tone={customer.isBlacklisted ? "success" : "danger"}
            />
            <View style={{ flex: 1 }}>
              <AppText variant="h3">{customer.isBlacklisted ? "Hapus dari blacklist" : "Tandai blacklist"}</AppText>
            </View>
          </View>
          <AppText variant="caption" color={colors.muted}>
            {customer.isBlacklisted
              ? "Setelah dihapus, pelanggan dapat kembali dipilih saat membuat booking."
              : "Pelanggan blacklist tidak dapat dipilih pada booking baru. Riwayat booking tetap tersimpan."}
          </AppText>
          <Button
            label={customer.isBlacklisted ? "Hapus dari Blacklist" : "Tandai sebagai Blacklist"}
            variant={customer.isBlacklisted ? "outline" : "danger"}
            size="sm"
            icon={customer.isBlacklisted ? "shield-checkmark-outline" : "ban-outline"}
            onPress={() =>
              customer.isBlacklisted ? handleToggleBlacklist() : setConfirmOpen(true)
            }
          />
        </Card>
      ) : null}

      <View>
        <SectionTitle title="Riwayat booking" action={`${bookings.length} booking`} />
        {bookings.length === 0 ? (
          <Card>
            <EmptyInline text="Pelanggan ini belum pernah memiliki booking." />
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                car={bookingCar(businessCars, booking.carId)}
                paymentStatus={paymentStatusFor(booking, businessPayments)}
                showCustomer={false}
              />
            ))}
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={confirmOpen}
        title="Tandai pelanggan sebagai blacklist?"
        message={`${customer.name} tidak akan bisa dipilih saat membuat booking baru. Anda dapat menghapus status ini kapan saja.`}
        confirmLabel="Ya, Blacklist"
        tone="danger"
        icon="ban-outline"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleToggleBlacklist}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  contactRow: {
    flexDirection: "row",
    gap: 10,
  },
  contactBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  waBtn: {
    backgroundColor: "#1FA855",
  },
  callBtn: {
    backgroundColor: colors.tint,
  },
  statRow: {
    flexDirection: "row",
    gap: 9,
  },
  statCard: {
    flex: 1,
    gap: 4,
    padding: 12,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  eyeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.tint,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
});
