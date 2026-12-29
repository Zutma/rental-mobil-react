import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { PRO_PRICE } from "@/domain/constants";
import { formatRupiah } from "@/domain/format";
import { countActiveCars, countActiveUsers } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

const FREE_FEATURES = [
  "Hingga 5 mobil aktif",
  "1 pengguna (pemilik saja)",
  "Laporan ringkasan bulanan",
];

const PRO_FEATURES = [
  "Mobil tanpa batas",
  "Hingga 5 pengguna (pemilik + 4 karyawan)",
  "Laporan rincian + ekspor teks",
];

function FeatureRow({ label }: { label: string }) {
  return (
    <View style={styles.featureRow}>
      <Ionicons name="checkmark-circle" size={18} color={colors.success} />
      <AppText variant="small" style={{ flex: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

export default function LanggananScreen() {
  const { business, businessCars, businessUsers, setPlan } = useApp();
  const toast = useToast();
  const [error, setError] = useState("");
  const [busyPlan, setBusyPlan] = useState<"free" | "pro" | null>(null);

  const plan = business?.plan ?? "free";
  const activeCars = countActiveCars(businessCars);
  const activeUsers = countActiveUsers(businessUsers);

  const changePlan = async (next: "free" | "pro") => {
    if (busyPlan) return;
    setError("");
    setBusyPlan(next);
    const result = await setPlan(next);
    setBusyPlan(null);
    if (!result.ok) {
      setError(result.error ?? "Gagal mengubah paket.");
      toast.show(result.error ?? "Gagal mengubah paket.", "error");
      return;
    }
    toast.show(`Paket berhasil diubah ke ${next === "pro" ? "Pro" : "Free"}.`);
  };

  return (
    <OwnerGate title="Langganan">
      <Screen contentStyle={{ gap: 16 }}>
        <AppHeader
          title="Langganan"
          subtitle="Bandingkan paket Free dan Pro"
        />

        <Card style={{ gap: 8 }}>
          <View style={styles.currentRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.muted}>
                Paket aktif
              </AppText>
              <AppText variant="h2">{plan === "pro" ? "Pro" : "Free"}</AppText>
            </View>
            <Badge
              label={plan === "pro" ? "Pro" : "Free"}
              tone={plan === "pro" ? "primary" : "neutral"}
            />
          </View>
          <AppText variant="caption" color={colors.muted}>
            {activeCars} mobil aktif · {activeUsers} pengguna aktif
          </AppText>
        </Card>

        {error ? (
          <InfoBanner tone="danger" title="Tidak dapat mengubah paket" message={error} />
        ) : null}

        <Card style={{ gap: 14 }}>
          <View style={styles.planHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h2">Free</AppText>
              <AppText variant="h3" color={colors.primaryDark}>
                Rp0
              </AppText>
            </View>
            {plan === "free" ? <Badge label="Paket Aktif" tone="success" size="sm" /> : null}
          </View>
          <View style={{ gap: 8 }}>
            {FREE_FEATURES.map((item) => (
              <FeatureRow key={item} label={item} />
            ))}
          </View>
          {plan === "pro" ? (
            <Button
              label="Kembali ke Free (demo)"
              variant="outline"
              icon="arrow-back-circle-outline"
              loading={busyPlan === "free"}
              disabled={Boolean(busyPlan) && busyPlan !== "free"}
              onPress={() => void changePlan("free")}
            />
          ) : (
            <Button label="Paket Aktif" variant="secondary" disabled />
          )}
        </Card>

        <Card style={[styles.proCard, { gap: 14 }]}>
          <View style={styles.planHeader}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="h2">Pro</AppText>
              <AppText variant="h3" color={colors.primaryDark}>
                {formatRupiah(PRO_PRICE)}
                <AppText variant="caption" color={colors.muted}>
                  {" "}
                  /bulan
                </AppText>
              </AppText>
            </View>
            {plan === "pro" ? <Badge label="Paket Aktif" tone="success" size="sm" /> : null}
          </View>
          <View style={{ gap: 8 }}>
            {PRO_FEATURES.map((item) => (
              <FeatureRow key={item} label={item} />
            ))}
          </View>
          {plan === "free" ? (
            <Button
              label="Aktifkan Pro (simulasi)"
              icon="rocket-outline"
              loading={busyPlan === "pro"}
              disabled={Boolean(busyPlan) && busyPlan !== "pro"}
              onPress={() => void changePlan("pro")}
            />
          ) : (
            <Button label="Paket Aktif" variant="secondary" disabled />
          )}
        </Card>

        <InfoBanner
          tone="neutral"
          icon="information-circle-outline"
          message="Ini simulasi paket untuk tugas. Tidak ada penagihan nyata; perubahan paket langsung berlaku untuk bisnis Anda."
        />
      </Screen>
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  currentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  proCard: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: colors.surface,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
