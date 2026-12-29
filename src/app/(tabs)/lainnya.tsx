import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar, BusinessLogo } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { IconBox, ListRow, type IconName } from "@/components/ui/Layout";
import { AppRefreshControl } from "@/components/ui/Refresh";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/ui/SyncBanner";
import { useToast } from "@/components/ui/Toast";
import { colors } from "@/constants/theme";
import { PLAN_LABEL } from "@/domain/labels";
import { countActiveUsers } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

interface MenuItem {
  key: string;
  title: string;
  subtitle?: string;
  icon: IconName;
  route: string;
  badge?: string;
}

export default function LainnyaScreen() {
  const { currentUser, business, businessUsers, isOwner, logout } = useApp();
  const toast = useToast();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const activeUsers = countActiveUsers(businessUsers);
  const planLabel = PLAN_LABEL[business?.plan ?? "free"];

  const menuItems: MenuItem[] = [
    {
      key: "profil",
      title: "Profil Saya",
      subtitle: currentUser?.email,
      icon: "person-outline",
      route: "/profil",
    },
    ...(isOwner
      ? [
          {
            key: "pengaturan",
            title: "Pengaturan Bisnis",
            subtitle: "Nama, alamat, dan kontak usaha",
            icon: "settings-outline" as IconName,
            route: "/pengaturan",
          },
          {
            key: "tim",
            title: "Tim",
            subtitle: `${activeUsers} pengguna aktif · maks. ${business?.plan === "pro" ? 5 : 1}`,
            icon: "people-outline" as IconName,
            route: "/tim",
          },
          {
            key: "laporan",
            title: "Laporan Bulanan",
            subtitle: "Pendapatan dan booking",
            icon: "bar-chart-outline" as IconName,
            route: "/laporan",
          },
        ]
      : []),
    {
      key: "langganan",
      title: "Langganan",
      subtitle: isOwner ? "Paket Free atau Pro" : "Paket bisnis diatur pemilik",
      icon: "sparkles-outline",
      route: "/langganan",
      badge: planLabel,
    },
    {
      key: "bantuan",
      title: "Bantuan",
      subtitle: "Pertanyaan yang sering diajukan",
      icon: "help-circle-outline",
      route: "/bantuan",
    },
  ];

  const confirmLogout = async () => {
    setLogoutOpen(false);
    await logout();
    toast.show("Anda telah keluar.", "info");
    router.replace("/masuk");
  };

  return (
    <Screen
      withTabBar
      contentStyle={{ gap: 16 }}
      refreshControl={<AppRefreshControl />}
    >
      <AppHeader title="Lainnya" showBack={false} />

      <SyncBanner />

      <Card style={{ gap: 12 }}>
        <View style={styles.profileRow}>
          <Avatar name={currentUser?.name ?? "Pengguna"} size={48} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="title">{currentUser?.name ?? "-"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {currentUser?.role === "owner" ? "Pemilik" : "Karyawan"} · {business?.name ?? "-"}
            </AppText>
          </View>
          <Badge label={planLabel} tone={business?.plan === "pro" ? "primary" : "neutral"} />
        </View>
        <View style={styles.businessRow}>
          <BusinessLogo uri={business?.logoUri} size={40} />
          <View style={{ flex: 1 }}>
            <AppText variant="smallStrong">{business?.name ?? "-"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {business?.city ?? "-"}
            </AppText>
          </View>
        </View>
      </Card>

      <Card style={{ paddingVertical: 2 }}>
        {menuItems.map((item, index) => (
          <ListRow
            key={item.key}
            icon={<IconBox name={item.icon} size={36} iconSize={18} />}
            title={item.title}
            subtitle={item.subtitle}
            right={
              item.badge ? (
                <Badge
                  label={item.badge}
                  tone={business?.plan === "pro" ? "primary" : "neutral"}
                  size="sm"
                />
              ) : undefined
            }
            onPress={() => router.push(item.route as never)}
            last={index === menuItems.length - 1}
          />
        ))}
      </Card>

      <Button
        label="Keluar"
        variant="outline"
        icon="log-out-outline"
        onPress={() => setLogoutOpen(true)}
      />

      <AppText variant="tiny" color={colors.subtle} align="center">
        RentalKu · Data tersimpan di Supabase
      </AppText>

      <ConfirmDialog
        visible={logoutOpen}
        title="Keluar dari akun?"
        message="Anda perlu masuk kembali untuk mengakses data bisnis."
        confirmLabel="Keluar"
        tone="danger"
        icon="log-out-outline"
        onConfirm={() => void confirmLogout()}
        onCancel={() => setLogoutOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  businessRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
});
