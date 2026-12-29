import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BookingCard } from "@/components/BookingCard";
import { MapCanvas } from "@/components/MapCanvas";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { EmptyInline, EmptyState } from "@/components/ui/EmptyState";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { colors, radius } from "@/constants/theme";
import { docExpiryItems, paymentStatusFor } from "@/domain/booking";
import { addHours, addMonths, startOfMonth } from "@/domain/date";
import { formatDateShort, formatRupiah, relativeTime } from "@/domain/format";
import { PLAN_LABEL } from "@/domain/labels";
import { countActiveCars, trialDaysLeft } from "@/domain/plan";
import { revenueInRange } from "@/domain/reports";
import { PRO_PRICE, TRIAL_DAYS } from "@/domain/constants";
import { useApp } from "@/store/AppProvider";
import {
  bookingCar,
  bookingCustomer,
  bookingsOverlappingDay,
  isBookingActive,
  sortBookings,
} from "@/features/bookings/helpers";

interface ActionItem {
  key: string;
  icon: IconName;
  tone: "danger" | "warning" | "info" | "primary" | "neutral";
  title: string;
  subtitle: string;
  route: string;
}

function greetingFor(date: Date): string {
  const hour = date.getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export default function BerandaScreen() {
  const {
    currentUser,
    business,
    isOwner,
    effectivePlan,
    limits,
    businessCars,
    businessBookings,
    businessPayments,
    businessCustomers,
    businessUsers,
  } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const now = useMemo(() => new Date(), []);
  const firstName = currentUser?.name.split(" ")[0] ?? "Pengguna";

  const derived = useMemo(() => {
    const activeCars = businessCars.filter((c) => c.status !== "arsip");
    const available = activeCars.filter((c) => c.status === "tersedia");
    const rented = activeCars.filter((c) => c.status === "disewa");
    const todayBookings = bookingsOverlappingDay(businessBookings, now);
    const monthStart = startOfMonth(now);
    const monthRevenue = revenueInRange(
      businessPayments,
      businessBookings,
      monthStart,
      addMonths(monthStart, 1),
    );
    const activeBookings = businessBookings.filter((b) => isBookingActive(b.status));

    const actions: ActionItem[] = [];
    if (isOwner) {
      for (const b of businessBookings) {
        if (b.status === "menunggu_bayar") {
          actions.push({
            key: `unpaid-${b.id}`,
            icon: "wallet-outline",
            tone: "warning",
            title: `${b.code} menunggu pembayaran`,
            subtitle: `${bookingCustomer(businessCustomers, b.customerId)?.name ?? "Pelanggan"} · ${formatRupiah(b.totalBill)}`,
            route: `/booking-detail/${b.id}`,
          });
        }
      }
      for (const b of businessBookings) {
        if (b.status === "sedang_berjalan" && new Date(b.endAt).getTime() < now.getTime()) {
          actions.push({
            key: `late-${b.id}`,
            icon: "time-outline",
            tone: "danger",
            title: `${b.code} telat kembali`,
            subtitle: `Jadwal kembali ${formatDateShort(b.endAt)} · segera check-in`,
            route: `/checkin/${b.id}`,
          });
        }
      }
      for (const item of docExpiryItems(activeCars, now)) {
        if (item.daysLeft <= 30) {
          actions.push({
            key: `doc-${item.carId}-${item.label}`,
            icon: "document-text-outline",
            tone: item.daysLeft <= 0 ? "danger" : "warning",
            title: `${item.label} ${item.plate} ${item.daysLeft <= 0 ? "kedaluwarsa" : "segera habis"}`,
            subtitle:
              item.daysLeft <= 0
                ? `Sudah lewat ${Math.abs(item.daysLeft)} hari`
                : `${item.daysLeft} hari lagi · ${formatDateShort(item.date)}`,
            route: `/kendaraan/${item.carId}`,
          });
        }
      }
      for (const car of activeCars) {
        if (!car.location.isOnline) {
          actions.push({
            key: `offline-${car.id}`,
            icon: "cloud-offline-outline",
            tone: "neutral",
            title: `GPS ${car.plate} offline`,
            subtitle: `Terakhir terlihat ${relativeTime(car.location.updatedAt, now)} · ${car.location.address}`,
            route: `/peta/${car.id}`,
          });
        }
      }
    } else {
      for (const b of activeBookings) {
        const car = bookingCar(businessCars, b.carId);
        const customer = bookingCustomer(businessCustomers, b.customerId);
        if (b.status === "akan_datang") {
          const dueToday = new Date(b.startAt).toDateString() === now.toDateString();
          actions.push({
            key: `checkout-${b.id}`,
            icon: "log-out-outline",
            tone: dueToday ? "primary" : "info",
            title: `${dueToday ? "Check-out hari ini" : "Jadwal check-out"} · ${b.code}`,
            subtitle: `${car ? `${car.brand} ${car.model} (${car.plate})` : "Mobil"} · ${customer?.name ?? "Pelanggan"}`,
            route: `/checkout/${b.id}`,
          });
        }
        if (b.status === "sedang_berjalan") {
          const due = new Date(b.endAt).getTime();
          const overdue = due < now.getTime();
          const dueSoon = due <= addHours(now, 24).getTime();
          if (overdue || dueSoon) {
            actions.push({
              key: `checkin-${b.id}`,
              icon: "log-in-outline",
              tone: overdue ? "danger" : "warning",
              title: `${overdue ? "Telat kembali" : "Jatuh tempo kembali"} · ${b.code}`,
              subtitle: `${car?.plate ?? "Mobil"} · jadwal ${formatDateShort(b.endAt)}`,
              route: `/checkin/${b.id}`,
            });
          }
        }
        if (paymentStatusFor(b, businessPayments) !== "lunas" && b.status === "menunggu_bayar") {
          actions.push({
            key: `unpaid-${b.id}`,
            icon: "wallet-outline",
            tone: "warning",
            title: `Tagihan ${b.code} belum dibayar`,
            subtitle: `Total ${formatRupiah(b.totalBill)} · ${customer?.name ?? "Pelanggan"}`,
            route: `/booking-detail/${b.id}`,
          });
        }
      }
    }

    const latestUpdate = activeCars
      .map((c) => c.location.updatedAt)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

    const mappedCars = activeCars.map((c) => ({
      id: c.id,
      plate: c.plate,
      status: c.status,
      label: `${c.brand} ${c.model}`,
      latitude: c.location.latitude,
      longitude: c.location.longitude,
    }));

    return {
      activeCars,
      available,
      rented,
      todayBookings: sortBookings(todayBookings),
      monthRevenue,
      actions,
      latestUpdate,
      mappedCars,
    };
  }, [businessBookings, businessCars, businessCustomers, businessPayments, isOwner, now]);

  const daysLeft = trialDaysLeft(business?.trialEndsAt, now);
  const activeCarCount = countActiveCars(businessCars);
  const activeUsers = businessUsers.filter((u) => u.status === "aktif").length;
  const totalActions = derived.actions.length;

  const planBanner = (() => {
    if (!business) return null;
    if (effectivePlan === "trial") {
      const progress = Math.max(0.08, Math.min(1, daysLeft / TRIAL_DAYS));
      return {
        tone: "primary" as const,
        icon: "rocket-outline" as IconName,
        title: `Pro Trial · ${daysLeft} hari tersisa`,
        subtitle: "Semua fitur Pro aktif: mobil tanpa batas, 5 pengguna, live GPS, dan laporan lengkap.",
        progress,
        cta: isOwner ? "Kelola" : undefined,
      };
    }
    if (effectivePlan === "pro") {
      return {
        tone: "success" as const,
        icon: "checkmark-circle-outline" as IconName,
        title: "Paket Pro aktif",
        subtitle: business.planRenewsAt
          ? `Berlaku sampai ${formatDateShort(business.planRenewsAt)} · ${formatRupiah(PRO_PRICE)}/bulan (simulasi)`
          : "Semua fitur Pro terbuka untuk tim Anda.",
        progress: 1,
        cta: isOwner ? "Kelola" : undefined,
      };
    }
    return {
      tone: "warning" as const,
      icon: "car-outline" as IconName,
      title: `${activeCarCount}/${limits.maxCars} mobil aktif · Free`,
      subtitle: isOwner
        ? `Paket Free mendukung ${limits.maxCars} mobil aktif dan ${limits.maxUsers} pengguna. Upgrade untuk membuka live GPS & laporan lengkap.`
        : `Paket Free: maksimal ${limits.maxCars} mobil aktif dan hanya pemilik yang dapat masuk.`,
      progress: Math.min(1, activeCarCount / limits.maxCars),
      cta: isOwner ? "Upgrade" : undefined,
    };
  })();

  const quickActions: { label: string; icon: IconName; primary?: boolean; route: string }[] = isOwner
    ? [
        { label: "Buat Booking", icon: "add-circle-outline", primary: true, route: "/booking-baru" },
        { label: "Tambah Mobil", icon: "car-outline", route: activeCarCount >= limits.maxCars ? "/langganan" : "/kendaraan/tambah" },
        { label: "Lacak Armada", icon: "navigate-outline", route: "/peta" },
        { label: "Tambah Pelanggan", icon: "person-add-outline", route: "/pelanggan/tambah" },
      ]
    : [
        { label: "Buat Booking", icon: "add-circle-outline", primary: true, route: "/booking-baru" },
        { label: "Check-out", icon: "log-out-outline", route: "/booking?status=akan_datang" },
        { label: "Check-in", icon: "log-in-outline", route: "/booking?status=sedang_berjalan" },
        { label: "Pelanggan", icon: "people-outline", route: "/pelanggan" },
      ];

  const kpis: {
    label: string;
    value: string;
    icon: IconName;
    tone: "success" | "info" | "primary" | "warning";
    small?: boolean;
  }[] = isOwner
    ? [
        {
          label: "Mobil Tersedia",
          value: String(derived.available.length),
          icon: "checkmark-circle-outline" as IconName,
          tone: "success" as const,
        },
        {
          label: "Sedang Disewa",
          value: String(derived.rented.length),
          icon: "car-sport-outline" as IconName,
          tone: "info" as const,
        },
        {
          label: "Booking Hari Ini",
          value: String(derived.todayBookings.length),
          icon: "calendar-outline" as IconName,
          tone: "primary" as const,
        },
        {
          label: "Pendapatan Bulan Ini",
          value: formatRupiah(derived.monthRevenue),
          icon: "cash-outline" as IconName,
          tone: "success" as const,
          small: true,
        },
      ]
    : [
        {
          label: "Mobil Tersedia",
          value: String(derived.available.length),
          icon: "checkmark-circle-outline" as IconName,
          tone: "success" as const,
        },
        {
          label: "Booking Hari Ini",
          value: String(derived.todayBookings.length),
          icon: "calendar-outline" as IconName,
          tone: "primary" as const,
        },
        {
          label: "Jatuh Tempo",
          value: String(
            businessBookings.filter(
              (b) =>
                b.status === "sedang_berjalan" &&
                new Date(b.endAt).getTime() <= addHours(now, 24).getTime(),
            ).length,
          ),
          icon: "time-outline" as IconName,
          tone: "warning" as const,
        },
      ];

  const kpiToneColors: Record<string, string> = {
    success: colors.success,
    info: colors.info,
    primary: colors.primaryDark,
    warning: colors.warning,
  };

  const notifItems: ActionItem[] = [
    ...derived.actions,
    ...(isOwner && effectivePlan === "trial"
      ? [
          {
            key: "trial",
            icon: "rocket-outline" as IconName,
            tone: "primary" as const,
            title: `Pro Trial tersisa ${daysLeft} hari`,
            subtitle: "Cek paket sebelum kembali ke Free.",
            route: "/langganan",
          },
        ]
      : []),
  ];

  return (
    <Screen>
      <View style={styles.headerRow}>
        <Avatar name={currentUser?.name ?? "Pengguna"} size={46} />
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="h1" numberOfLines={1} style={{ fontSize: 22 }}>
            {greetingFor(now)}, {firstName}
          </AppText>
          <View style={styles.headerMeta}>
            <AppText variant="small" color={colors.muted} numberOfLines={1}>
              {business?.name ?? "Bisnis Anda"}
            </AppText>
            <Badge
              label={isOwner ? "Pemilik" : "Karyawan"}
              tone={isOwner ? "primary" : "info"}
              size="sm"
            />
          </View>
        </View>
        <View>
          <IconButton
            icon="notifications-outline"
            onPress={() => setNotifOpen(true)}
            accessibilityLabel={`Notifikasi, ${totalActions} item`}
          />
          {totalActions > 0 ? <View style={styles.notifDot} /> : null}
        </View>
      </View>

      {planBanner ? (
        <Card
          onPress={planBanner.cta ? () => router.push("/langganan") : undefined}
          style={[
            styles.planCard,
            {
              backgroundColor:
                planBanner.tone === "primary"
                  ? colors.tint
                  : planBanner.tone === "success"
                    ? "#EFFAF1"
                    : "#FFF8E7",
              borderColor:
                planBanner.tone === "primary"
                  ? colors.tintStrong
                  : planBanner.tone === "success"
                    ? "#CFEED6"
                    : "#FCE6B0",
            },
          ]}
        >
          <View style={styles.planTop}>
            <IconBox name={planBanner.icon} size={38} tone={planBanner.tone === "warning" ? "warning" : planBanner.tone === "success" ? "success" : "tint"} />
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="title">{planBanner.title}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {PLAN_LABEL[effectivePlan === "trial" ? "trial" : effectivePlan === "pro" ? "pro" : "free"]}
                {isOwner && effectivePlan !== "free" && ` · ${activeUsers}/${limits.maxUsers} pengguna`}
              </AppText>
            </View>
            {planBanner.cta ? (
              <View style={styles.planCta}>
                <AppText variant="smallStrong" color={colors.primaryDark}>
                  {planBanner.cta}
                </AppText>
                <Ionicons name="chevron-forward" size={15} color={colors.primaryDark} />
              </View>
            ) : null}
          </View>
          <AppText variant="caption" color={colors.muted}>
            {planBanner.subtitle}
          </AppText>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(planBanner.progress * 100)}%`,
                  backgroundColor:
                    planBanner.tone === "warning" ? colors.warning : colors.primary,
                },
              ]}
            />
          </View>
        </Card>
      ) : null}

      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <Card key={kpi.label} style={[styles.kpiCard, kpis.length === 3 ? { flex: 1 } : { width: "48%" }]}>
            <View style={styles.kpiTop}>
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }} numberOfLines={2}>
                {kpi.label}
              </AppText>
              <Ionicons name={kpi.icon} size={18} color={kpiToneColors[kpi.tone]} />
            </View>
            <AppText
              variant="h2"
              numberOfLines={1}
              style={kpi.small ? { fontSize: 17, lineHeight: 25 } : { fontSize: 26, lineHeight: 33 }}
            >
              {kpi.value}
            </AppText>
          </Card>
        ))}
      </View>

      <View>
        <SectionTitle title="Aksi cepat" />
        <View style={styles.quickGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.label}
              onPress={() => router.push(action.route)}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [styles.quickCard, pressed ? { opacity: 0.82 } : null]}
            >
              <View
                style={[
                  styles.quickIcon,
                  { backgroundColor: action.primary ? colors.primary : colors.tint },
                ]}
              >
                <Ionicons
                  name={action.icon}
                  size={22}
                  color={action.primary ? colors.text : colors.primaryDark}
                />
              </View>
              <AppText variant="smallStrong" align="center" style={{ lineHeight: 17 }}>
                {action.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <View>
        <SectionTitle
          title={isOwner ? "Perlu tindakan" : "Tugas saya"}
          action={totalActions > 0 ? `${totalActions} item` : undefined}
          onAction={() => setNotifOpen(true)}
        />
        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          {derived.actions.length === 0 ? (
            <EmptyInline text="Tidak ada tindakan mendesak. Semua booking dan dokumen aman." />
          ) : (
            derived.actions.slice(0, 4).map((action, index) => (
              <Pressable
                key={action.key}
                onPress={() => router.push(action.route)}
                accessibilityRole="button"
                accessibilityLabel={action.title}
                style={({ pressed }) => [styles.actionRow, pressed ? { opacity: 0.7 } : null]}
              >
                <IconBox name={action.icon} size={38} tone={action.tone} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="smallStrong">{action.title}</AppText>
                  <AppText variant="caption" color={colors.muted} numberOfLines={2}>
                    {action.subtitle}
                  </AppText>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
              </Pressable>
            ))
          )}
        </Card>
      </View>

      <View>
        <SectionTitle
          title="Booking hari ini"
          action="Lihat semua"
          onAction={() => router.push("/booking")}
        />
        {derived.todayBookings.length === 0 ? (
          <Card>
            <EmptyState
              icon="calendar-outline"
              title="Belum ada booking hari ini"
              description="Jadwal sewa yang aktif atau check-in hari ini akan muncul di sini."
              actionLabel="Buat Booking"
              onAction={() => router.push("/booking-baru")}
            />
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {derived.todayBookings.slice(0, 3).map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                car={bookingCar(businessCars, booking.carId)}
                customer={bookingCustomer(businessCustomers, booking.customerId)}
                paymentStatus={paymentStatusFor(booking, businessPayments)}
              />
            ))}
          </View>
        )}
      </View>

      <View>
        <SectionTitle title="Mobil di Jalan" action="Buka peta" onAction={() => router.push("/peta")} />
        <Card padded={false} style={{ padding: 12, gap: 10 }}>
          {derived.mappedCars.length === 0 ? (
            <EmptyState
              icon="map-outline"
              title="Belum ada armada aktif"
              description="Tambahkan mobil agar lokasinya tampil di peta."
            />
          ) : (
            <>
              <MapCanvas
                cars={derived.mappedCars}
                height={172}
                onPressCar={(id) => router.push(`/peta/${id}`)}
              />
              <View style={styles.mapFooter}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                  <View style={styles.liveDot} />
                  <AppText variant="caption" color={colors.muted}>
                    {derived.activeCars.length} mobil aktif
                    {derived.latestUpdate
                      ? ` · Update ${relativeTime(derived.latestUpdate, now)}`
                      : ""}
                  </AppText>
                </View>
                <Pressable
                  onPress={() => router.push("/peta")}
                  accessibilityRole="button"
                  style={styles.mapLink}
                >
                  <AppText variant="smallStrong" color={colors.primaryDark}>
                    Peta Armada
                  </AppText>
                  <Ionicons name="arrow-forward" size={15} color={colors.primaryDark} />
                </Pressable>
              </View>
            </>
          )}
        </Card>
      </View>

      {!isOwner ? (
        <InfoBanner
          tone="neutral"
          icon="information-circle-outline"
          message="Mode karyawan: omzet, laporan, tim, langganan, dan pengaturan bisnis hanya dapat diakses oleh pemilik."
        />
      ) : null}

      <BottomSheet
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifikasi"
        subtitle={
          notifItems.length > 0
            ? `${notifItems.length} hal yang perlu diperhatikan`
            : "Tidak ada notifikasi baru"
        }
        maxHeight="80%"
      >
        {notifItems.length === 0 ? (
          <AppText variant="small" color={colors.muted}>
            Semua beres. Kami akan mengingatkan Anda saat ada pembayaran tertunda, dokumen mendekati
            kedaluwarsa, atau jadwal check-in.
          </AppText>
        ) : (
          notifItems.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => {
                setNotifOpen(false);
                router.push(item.route);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.notifRow,
                pressed ? { opacity: 0.75 } : null,
              ]}
            >
              <IconBox name={item.icon} size={38} tone={item.tone} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="smallStrong">{item.title}</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {item.subtitle}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.subtle} />
            </Pressable>
          ))
        )}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  notifDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  planCard: {
    gap: 10,
  },
  planTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  planCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: radius.full,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: "rgba(31, 35, 40, 0.08)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "space-between",
  },
  kpiCard: {
    padding: 13,
    gap: 6,
  },
  kpiTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 4,
  },
  quickGrid: {
    flexDirection: "row",
    gap: 9,
  },
  quickCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 8,
    shadowColor: "#1F2328",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 11,
  },
  mapFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 2,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  mapLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  notifRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 8,
  },
});
