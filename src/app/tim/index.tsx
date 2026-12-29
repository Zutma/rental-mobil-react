import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { PLAN_LABEL } from "@/domain/labels";
import { countActiveUsers, getPlanLimits } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

function TeamContent() {
  const { business, businessUsers, isOwner, setUserStatus } = useApp();
  const toast = useToast();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const plan = business?.plan ?? "free";
  const limits = getPlanLimits(plan);
  const activeUsers = countActiveUsers(businessUsers);
  const quotaReached = activeUsers >= limits.maxUsers;
  const owner = businessUsers.find((u) => u.role === "owner");
  const employees = businessUsers
    .filter((u) => u.role !== "owner")
    .sort((a, b) => a.name.localeCompare(b.name));

  const addEmployee = () => {
    if (quotaReached) {
      setPaywallOpen(true);
      return;
    }
    router.push("/tim/tambah");
  };

  const toggleStatus = async (id: string, status: "aktif" | "nonaktif") => {
    if (busyId) return;
    setBusyId(id);
    const result = await setUserStatus(id, status);
    setBusyId(null);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengubah status karyawan.", "error");
      return;
    }
    toast.show(status === "aktif" ? "Karyawan diaktifkan." : "Karyawan dinonaktifkan.");
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <AppHeader
        title="Tim"
        subtitle={`${activeUsers} pengguna aktif · maks. ${limits.maxUsers}`}
        right={
          isOwner ? (
            <Button
              label="Tambah"
              size="sm"
              icon="person-add-outline"
              fullWidth={false}
              onPress={addEmployee}
            />
          ) : undefined
        }
      />

      <InfoBanner
        tone="neutral"
        icon="information-circle-outline"
        message={
          plan === "pro"
            ? "Paket Pro mendukung pemilik + maksimal 4 karyawan (5 pengguna aktif)."
            : "Paket Free hanya untuk pemilik (1 pengguna). Upgrade ke Pro untuk menambah karyawan."
        }
      />

      {owner ? (
        <Card style={{ gap: 10 }}>
          <AppText variant="h3">Pemilik</AppText>
          <View style={styles.userRow}>
            <Avatar name={owner.name} size={42} />
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="title">{owner.name}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {owner.email}
              </AppText>
            </View>
            <Badge label="Pemilik" tone="primary" size="sm" />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <AppText variant="h3">Karyawan</AppText>
        {employees.length === 0 ? (
          <Card>
            <AppText variant="small" color={colors.muted} align="center">
              Belum ada karyawan.
            </AppText>
          </Card>
        ) : (
          employees.map((employee) => (
            <Card key={employee.id} style={{ gap: 10 }}>
              <View style={styles.userRow}>
                <Avatar name={employee.name} size={42} tone="neutral" />
                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="title">{employee.name}</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {employee.email}
                  </AppText>
                </View>
                <Badge
                  label={employee.status === "aktif" ? "Aktif" : "Nonaktif"}
                  tone={employee.status === "aktif" ? "success" : "neutral"}
                  size="sm"
                />
              </View>
              <Button
                label={employee.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                variant={employee.status === "aktif" ? "outline" : "secondary"}
                size="sm"
                icon={employee.status === "aktif" ? "pause-circle-outline" : "play-circle-outline"}
                loading={busyId === employee.id}
                onPress={() =>
                  void toggleStatus(
                    employee.id,
                    employee.status === "aktif" ? "nonaktif" : "aktif",
                  )
                }
              />
            </Card>
          ))
        )}
      </View>

      <AppText variant="caption" color={colors.muted}>
        Paket {PLAN_LABEL[plan]} · karyawan masuk memakai email dan kata sandi yang dibuat
        pemilik.
      </AppText>

      <PaywallSheet
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        title={plan === "free" ? "Tambah Karyawan dengan Pro" : "Batas Pengguna Pro"}
        message={
          plan === "free"
            ? "Paket Free hanya untuk pemilik (1 pengguna). Upgrade ke Pro untuk menambah maksimal 4 karyawan."
            : "Batas 5 pengguna aktif paket Pro sudah tercapai. Nonaktifkan karyawan lain terlebih dahulu."
        }
        lockedFeature="Hingga 5 pengguna tim"
      />
    </Screen>
  );
}

export default function TimScreen() {
  return (
    <OwnerGate title="Tim">
      <TeamContent />
    </OwnerGate>
  );
}

const styles = StyleSheet.create({
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
