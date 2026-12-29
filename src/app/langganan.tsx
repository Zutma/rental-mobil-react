import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card, Divider } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { PRO_PRICE, TRIAL_DAYS } from "@/domain/constants";
import { formatDateShort, formatRupiah } from "@/domain/format";
import { PLAN_LABEL } from "@/domain/labels";
import { countActiveCars, seatsUsed, trialDaysLeft } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

type ConfirmAction =
  | { kind: "trial" }
  | { kind: "pro" }
  | { kind: "demo"; mode: "free" | "trial" | "pro" };

interface PlanCardDef {
  id: "free" | "trial" | "pro";
  name: string;
  icon: IconName;
  price: string;
  period: string;
  tagline: string;
  badge?: string;
  features: string[];
}

const PLAN_CARDS: PlanCardDef[] = [
  {
    id: "free",
    name: "Free",
    icon: "leaf-outline",
    price: "Rp0",
    period: "selamanya",
    tagline: "Untuk rental yang baru mulai",
    features: [
      "Maksimal 5 mobil aktif",
      "1 pengguna (pemilik)",
      "Lokasi terakhir armada",
      "Ringkasan laporan bulanan",
      "Booking, pelanggan & invoice",
    ],
  },
  {
    id: "trial",
    name: "Pro Trial",
    icon: "sparkles-outline",
    price: "Gratis",
    period: `${TRIAL_DAYS} hari`,
    tagline: "Coba semua fitur Pro tanpa biaya",
    badge: "14 hari gratis",
    features: [
      "Mobil tanpa batas",
      "Hingga 5 pengguna tim",
      "Live GPS dummy, geofence & riwayat 30 hari",
      "Laporan lengkap + ekspor teks",
      "Semua fitur Free",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    icon: "rocket-outline",
    price: formatRupiah(PRO_PRICE),
    period: "/bulan",
    tagline: "Untuk rental yang berkembang",
    badge: "Paling populer",
    features: [
      "Mobil tanpa batas",
      "Hingga 5 pengguna tim",
      "Live GPS dummy, geofence & riwayat 30 hari",
      "Laporan lengkap + ekspor teks",
      "Semua fitur Free",
    ],
  },
];

const COMPARE_ROWS: { label: string; free: string; pro: string }[] = [
  { label: "Mobil aktif", free: "5 mobil", pro: "Tanpa batas" },
  { label: "Pengguna tim", free: "1 pemilik", pro: "5 pengguna total" },
  { label: "Pelacakan armada", free: "Lokasi terakhir", pro: "Live GPS dummy, geofence, riwayat 30 hari" },
  { label: "Laporan", free: "Ringkasan", pro: "Lengkap + ekspor" },
  { label: "Booking & invoice", free: "Ya", pro: "Ya" },
  { label: "Antar-jemput & deposit", free: "Ya", pro: "Ya" },
];

const DEMO_MODES: { mode: "free" | "trial" | "pro"; label: string; icon: IconName }[] = [
  { mode: "trial", label: "Pro Trial", icon: "sparkles-outline" },
  { mode: "pro", label: "Pro", icon: "rocket-outline" },
  { mode: "free", label: "Free", icon: "leaf-outline" },
];

export default function LanggananScreen() {
  const {
    business,
    effectivePlan,
    limits,
    businessCars,
    businessUsers,
    businessInvites,
    setPlan,
    resetDemo,
  } = useApp();
  const toast = useToast();
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const now = useMemo(() => new Date(), []);

  const trialExpired = business?.plan === "trial" && effectivePlan === "free";
  const daysLeft = trialDaysLeft(business?.trialEndsAt, now);
  const activeCars = countActiveCars(businessCars);
  const usedSeats = seatsUsed(businessUsers, businessInvites, now);
  const planLabel = PLAN_LABEL[effectivePlan];

  const confirmContent = (() => {
    if (!confirm) return null;
    if (confirm.kind === "trial") {
      return {
        title: `Mulai Pro Trial ${TRIAL_DAYS} hari?`,
        message: `Semua fitur Pro terbuka gratis selama ${TRIAL_DAYS} hari. Setelah masa trial berakhir, bisnis kembali ke paket Free (maks. 5 mobil aktif dan 1 pengguna) tanpa tagihan otomatis.`,
        confirmLabel: "Mulai Pro Trial",
        tone: "primary" as const,
        icon: "sparkles-outline" as IconName,
      };
    }
    if (confirm.kind === "pro") {
      return {
        title: "Aktifkan paket Pro?",
        message: `Ini simulasi demo: tidak ada penagihan nyata. Paket Pro seharga ${formatRupiah(PRO_PRICE)}/bulan langsung aktif, membuka mobil tanpa batas, 5 pengguna tim, live GPS dummy, dan laporan lengkap + ekspor.`,
        confirmLabel: "Aktifkan Pro",
        tone: "primary" as const,
        icon: "rocket-outline" as IconName,
      };
    }
    const modeLabel =
      confirm.mode === "free" ? "Free" : confirm.mode === "trial" ? "Pro Trial 14 hari" : "Pro";
    return {
      title: `Reset data demo ke ${modeLabel}?`,
      message:
        "Semua data lokal saat ini akan diganti dengan data contoh Rental Budi dan Anda akan masuk sebagai pemilik demo (budi@rentalbudi.id). Perubahan pada akun saat ini akan hilang.",
      confirmLabel: "Reset Data Demo",
      tone: "danger" as const,
      icon: "refresh-circle-outline" as IconName,
    };
  })();

  const handleConfirm = () => {
    const action = confirm;
    setConfirm(null);
    if (!action) return;
    if (action.kind === "trial" || action.kind === "pro") {
      const result = setPlan(action.kind);
      if (!result.ok) {
        toast.show(result.error ?? "Gagal mengubah paket.", "error");
        return;
      }
      toast.show(
        action.kind === "trial"
          ? `Pro Trial ${TRIAL_DAYS} hari aktif. Semua fitur Pro terbuka.`
          : "Paket Pro aktif (simulasi tanpa penagihan).",
      );
      return;
    }
    resetDemo(action.mode);
    const modeLabel =
      action.mode === "free" ? "Free" : action.mode === "trial" ? "Pro Trial 14 hari" : "Pro";
    toast.show(`Data demo direset ke ${modeLabel} dan masuk sebagai pemilik demo.`);
    router.replace("/beranda");
  };

  const trialButton = (() => {
    if (effectivePlan === "trial") {
      return {
        label:
          daysLeft > 0 ? `Trial Aktif · ${daysLeft} hari tersisa` : "Trial Aktif",
        disabled: true,
        onPress: undefined as (() => void) | undefined,
      };
    }
    if (effectivePlan === "pro") {
      return { label: "Sudah di Paket Pro", disabled: true, onPress: undefined };
    }
    if (trialExpired) {
      return { label: "Pro Trial Sudah Digunakan", disabled: true, onPress: undefined };
    }
    return {
      label: `Mulai Pro Trial ${TRIAL_DAYS} Hari`,
      disabled: false,
      onPress: () => setConfirm({ kind: "trial" }),
    };
  })();

  const proButton = (() => {
    if (effectivePlan === "pro") {
      return { label: "Paket Aktif · Pro", disabled: true, onPress: undefined as (() => void) | undefined };
    }
    return {
      label: effectivePlan === "trial" ? "Aktifkan Pro Sekarang" : "Upgrade ke Pro",
      disabled: false,
      onPress: () => setConfirm({ kind: "pro" }),
    };
  })();

  return (
    <OwnerGate title="Langganan">
      <Screen>
        <AppHeader title="Langganan" subtitle={business?.name ?? "Paket bisnis"} />

        {/* ---------- Hero paket aktif ---------- */}
        <Card style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Ionicons
                name={
                  effectivePlan === "trial"
                    ? "sparkles"
                    : effectivePlan === "pro"
                      ? "rocket"
                      : "leaf"
                }
                size={24}
                color={colors.primaryDark}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h2">Paket {planLabel}</AppText>
              <AppText variant="small" color={colors.muted}>
                {effectivePlan === "trial"
                  ? `Sisa ${daysLeft} hari · berakhir ${business?.trialEndsAt ? formatDateShort(business.trialEndsAt) : "-"}`
                  : effectivePlan === "pro"
                    ? `${formatRupiah(PRO_PRICE)}/bulan · simulasi tanpa penagihan${business?.planRenewsAt ? ` · berlaku s.d. ${formatDateShort(business.planRenewsAt)}` : ""}`
                    : trialExpired
                      ? "Masa Pro Trial 14 hari sudah berakhir"
                      : "Paket gratis · fitur dasar untuk bisnis kecil"}
              </AppText>
            </View>
            <Badge
              label={planLabel}
              tone={effectivePlan === "free" ? "neutral" : "primary"}
            />
          </View>

          <View style={styles.quotaGrid}>
            <View style={styles.quotaItem}>
              <IconBox name="car-sport-outline" size={34} iconSize={17} />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="caption" color={colors.muted}>
                  Mobil aktif
                </AppText>
                <AppText variant="title">
                  {activeCars}
                  {Number.isFinite(limits.maxCars) ? `/${limits.maxCars}` : ""}
                  {!Number.isFinite(limits.maxCars) ? " · tanpa batas" : ""}
                </AppText>
              </View>
            </View>
            <View style={styles.quotaItem}>
              <IconBox name="people-outline" size={34} iconSize={17} />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="caption" color={colors.muted}>
                  Pengguna terpakai
                </AppText>
                <AppText variant="title">
                  {usedSeats}
                  {Number.isFinite(limits.maxUsers) ? `/${limits.maxUsers}` : ""}
                </AppText>
              </View>
            </View>
          </View>

          {effectivePlan === "trial" ? (
            <InfoBanner
              tone="info"
              icon="time-outline"
              message={`Setelah ${TRIAL_DAYS} hari, paket kembali ke Free: maksimal 5 mobil aktif, 1 pemilik, lokasi terakhir, dan laporan ringkasan. Aktifkan Pro kapan saja untuk membuka kembali semua fitur.`}
            />
          ) : trialExpired ? (
            <InfoBanner
              tone="warning"
              icon="alert-circle-outline"
              title="Pro Trial sudah berakhir"
              message="Bisnis kembali ke paket Free: maksimal 5 mobil aktif, hanya pemilik yang aktif, armada tidak bisa ditambah jika sudah 5, fitur live GPS dan laporan lengkap terkunci. Aktifkan Pro untuk membukanya kembali."
            />
          ) : effectivePlan === "free" ? (
            <InfoBanner
              tone="neutral"
              icon="information-circle-outline"
              message="Paket Free mencakup 5 mobil aktif, 1 pengguna (pemilik), lokasi terakhir armada, dan ringkasan laporan. Coba Pro Trial 14 hari untuk membuka seluruh fitur Pro."
            />
          ) : (
            <InfoBanner
              tone="success"
              icon="checkmark-circle-outline"
              message="Semua fitur Pro aktif: mobil tanpa batas, hingga 5 pengguna tim, live GPS dummy dengan geofence dan riwayat 30 hari, serta laporan lengkap dengan ekspor teks."
            />
          )}
        </Card>

        {/* ---------- Pilihan paket ---------- */}
        <View>
          <SectionTitle title="Pilih paket" />
          <View style={{ gap: 12 }}>
            {PLAN_CARDS.map((plan) => {
              const isCurrent =
                (plan.id === "free" && effectivePlan === "free") ||
                (plan.id === "trial" && effectivePlan === "trial") ||
                (plan.id === "pro" && effectivePlan === "pro");
              const cta =
                plan.id === "free"
                  ? {
                      label: isCurrent ? "Paket Aktif" : "Termasuk di semua paket",
                      disabled: true,
                      onPress: undefined as (() => void) | undefined,
                    }
                  : plan.id === "trial"
                    ? {
                        label: trialButton.label,
                        disabled: trialButton.disabled,
                        onPress: trialButton.onPress,
                      }
                    : proButton;
              return (
                <Card
                  key={plan.id}
                  style={[
                    styles.planCard,
                    plan.id === "pro" ? { borderColor: colors.primary, borderWidth: 1.5 } : null,
                    isCurrent ? { backgroundColor: colors.tint } : null,
                  ]}
                >
                  <View style={styles.planHead}>
                    <IconBox
                      name={plan.icon}
                      size={42}
                      iconSize={21}
                      tone={isCurrent ? "primary" : "tint"}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <AppText variant="h3">{plan.name}</AppText>
                        {isCurrent ? <Badge label="Paket aktif" tone="success" size="sm" /> : null}
                        {plan.badge && !isCurrent ? (
                          <Badge label={plan.badge} tone="primary" size="sm" />
                        ) : null}
                      </View>
                      <AppText variant="caption" color={colors.muted}>
                        {plan.tagline}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.priceRow}>
                    <AppText variant="h1" color={colors.primaryDark}>
                      {plan.price}
                    </AppText>
                    <AppText variant="small" color={colors.muted} style={{ marginTop: 8 }}>
                      {plan.period}
                    </AppText>
                  </View>

                  <View style={{ gap: 8 }}>
                    {plan.features.map((feature) => (
                      <View key={feature} style={styles.featureRow}>
                        <Ionicons
                          name="checkmark-circle"
                          size={17}
                          color={plan.id === "free" ? colors.muted : colors.success}
                        />
                        <AppText variant="small" style={{ flex: 1 }}>
                          {feature}
                        </AppText>
                      </View>
                    ))}
                  </View>

                  {cta.onPress ? (
                    <Button
                      label={cta.label}
                      icon={
                        plan.id === "trial"
                          ? "sparkles-outline"
                          : plan.id === "pro"
                            ? "rocket-outline"
                            : undefined
                      }
                      variant={plan.id === "pro" ? "primary" : "secondary"}
                      onPress={cta.onPress}
                    />
                  ) : (
                    <Button label={cta.label} variant="outline" disabled />
                  )}
                </Card>
              );
            })}
          </View>
        </View>

        {/* ---------- Perbandingan fitur ---------- */}
        <View>
          <SectionTitle title="Perbandingan fitur" />
          <Card padded={false} style={{ overflow: "hidden" }}>
            <View style={styles.tableHead}>
              <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.colFeature}>
                FITUR
              </AppText>
              <AppText variant="tiny" weight="bold" color={colors.muted} style={styles.colFree}>
                FREE
              </AppText>
              <AppText variant="tiny" weight="bold" color={colors.primaryDark} style={styles.colPro}>
                PRO
              </AppText>
            </View>
            {COMPARE_ROWS.map((row, index) => (
              <View
                key={row.label}
                style={[
                  styles.tableRow,
                  index < COMPARE_ROWS.length - 1 ? styles.tableRowBorder : null,
                ]}
              >
                <AppText variant="smallStrong" style={styles.colFeature}>
                  {row.label}
                </AppText>
                <AppText variant="caption" color={colors.muted} style={styles.colFree}>
                  {row.free}
                </AppText>
                <AppText variant="caption" color={colors.text} style={styles.colPro}>
                  {row.pro}
                </AppText>
              </View>
            ))}
          </Card>
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 8, paddingHorizontal: 4 }}>
            Pembayaran paket Pro belum nyata: seluruh aktivasi hanya simulasi demo di perangkat ini
            dan tidak ada biaya yang ditagihkan.
          </AppText>
        </View>

        {/* ---------- Mode demo ---------- */}
        <View>
          <SectionTitle title="Mode Demo" action="Khusus presentasi" />
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <IconBox name="flask-outline" size={40} iconSize={20} tone="warning" />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="title">Reset data contoh</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Kembalikan data Rental Budi dan uji tiap paket dengan cepat.
                </AppText>
              </View>
            </View>

            <InfoBanner
              tone="neutral"
              icon="information-circle-outline"
              message="Reset demo mengganti semua data lokal dengan data contoh (5 mobil, 8 pelanggan, 9 booking, 17 transaksi pembayaran) dan masuk sebagai pemilik demo budi@rentalbudi.id / rentalku123. Akun karyawan demo: dedi@rentalbudi.id / rentalku123. Di paket Free, akun karyawan dinonaktifkan dan undangan dibatalkan."
            />

            <View style={{ gap: 8 }}>
              {DEMO_MODES.map((item) => (
                <Button
                  key={item.mode}
                  label={`Reset Demo · ${item.label}`}
                  icon={item.icon}
                  variant={item.mode === "free" ? "outline" : "secondary"}
                  size="sm"
                  onPress={() => setConfirm({ kind: "demo", mode: item.mode })}
                />
              ))}
            </View>
            <AppText variant="caption" color={colors.muted}>
              Setiap reset mengembalikan seluruh perubahan booking, mobil, pelanggan, pengaturan, dan
              akun ke kondisi awal data contoh.
            </AppText>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="key-outline" size={15} color={colors.muted} />
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
                Akun demo: budi@rentalbudi.id (Pemilik), dedi@rentalbudi.id (Karyawan) · kata sandi
                rentalku123
              </AppText>
            </View>
          </Card>
        </View>

        <ConfirmDialog
          visible={confirm !== null}
          title={confirmContent?.title ?? ""}
          message={confirmContent?.message ?? ""}
          confirmLabel={confirmContent?.confirmLabel}
          cancelLabel="Batal"
          tone={confirmContent?.tone ?? "primary"}
          icon={confirmContent?.icon}
          onCancel={() => setConfirm(null)}
          onConfirm={handleConfirm}
        />
      </Screen>
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: 12,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  quotaGrid: {
    flexDirection: "row",
    gap: 10,
  },
  quotaItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  planCard: {
    gap: 13,
  },
  planHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 5,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  colFeature: {
    flex: 1.25,
  },
  colFree: {
    flex: 0.85,
  },
  colPro: {
    flex: 1.15,
  },
});
