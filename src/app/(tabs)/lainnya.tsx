import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet, ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { IconBox, ListRow, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/theme";
import { PLAN_LABEL } from "@/domain/labels";
import { countPendingInvites } from "@/domain/plan";
import { useApp } from "@/store/AppProvider";

interface MenuDef {
  key: string;
  title: string;
  subtitle?: string;
  icon: IconName;
  tone: "tint" | "info" | "success" | "warning" | "neutral" | "danger";
  route?: string;
  danger?: boolean;
  rightText?: string;
  onPress?: () => void;
}

export default function LainnyaScreen() {
  const {
    currentUser,
    business,
    isOwner,
    effectivePlan,
    businessUsers,
    businessInvites,
    logout,
  } = useApp();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const planLabel =
    effectivePlan === "trial" ? "Pro Trial" : effectivePlan === "pro" ? "Pro" : PLAN_LABEL.free;
  const activeUsers = businessUsers.filter((u) => u.status === "aktif").length;
  const pendingInvites = countPendingInvites(businessInvites);

  const ownerBusinessMenu: MenuDef[] = [
    {
      key: "pengaturan",
      title: "Pengaturan Bisnis",
      subtitle: "Profil bisnis, merek & model, dan keamanan",
      icon: "settings-outline",
      tone: "neutral",
      route: "/pengaturan",
    },
    {
      key: "tim",
      title: "Tim & Karyawan",
      subtitle: `${activeUsers} aktif${pendingInvites > 0 ? ` · ${pendingInvites} undangan menunggu` : " · kelola akses"}`,
      icon: "people-outline",
      tone: "info",
      route: "/tim",
    },
    {
      key: "langganan",
      title: "Langganan",
      subtitle:
        effectivePlan === "free"
          ? "Paket Free · upgrade ke Pro"
          : effectivePlan === "trial"
            ? "Pro Trial aktif · kelola paket"
            : "Pro aktif · simulasi Rp99.000/bulan",
      icon: "card-outline",
      tone: "success",
      route: "/langganan",
      rightText: planLabel,
    },
    {
      key: "laporan",
      title: "Laporan",
      subtitle: "Pendapatan, armada terlaris, dan ekspor",
      icon: "bar-chart-outline",
      tone: "warning",
      route: "/laporan",
    },
  ];

  const operationalMenu: MenuDef[] = [
    {
      key: "pelanggan",
      title: "Pelanggan",
      subtitle: isOwner ? "Database pelanggan & daftar blacklist" : "Database pelanggan rental",
      icon: "person-circle-outline",
      tone: "tint",
      route: "/pelanggan",
    },
  ];

  const accountMenu: MenuDef[] = [
    {
      key: "profil",
      title: "Profil Saya",
      subtitle: "Ubah nama, kontak, dan kata sandi",
      icon: "person-outline",
      tone: "neutral",
      route: "/profil",
    },
    {
      key: "bantuan",
      title: "Bantuan & Panduan",
      subtitle: "FAQ, alur kerja, dan info demo",
      icon: "help-circle-outline",
      tone: "neutral",
      route: "/bantuan",
    },
    {
      key: "keluar",
      title: "Keluar",
      icon: "log-out-outline",
      tone: "danger",
      danger: true,
      onPress: () => setLogoutOpen(true),
    },
  ];

  const groups: { title: string; items: MenuDef[] }[] = isOwner
    ? [
        { title: "Kelola Bisnis", items: ownerBusinessMenu },
        { title: "Operasional", items: operationalMenu },
        { title: "Akun", items: accountMenu },
      ]
    : [{ title: "Operasional", items: operationalMenu }, { title: "Akun", items: accountMenu }];

  return (
    <Screen>
      <AppHeader title="Lainnya" subtitle={business?.name ?? "RentalKu"} showBack={false} />

      <Card onPress={() => router.push("/profil")} accessibilityLabel="Buka profil saya">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar name={currentUser?.name ?? "Pengguna"} size={50} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h3" numberOfLines={1}>
              {currentUser?.name}
            </AppText>
            <AppText variant="caption" color={colors.muted} numberOfLines={1}>
              {isOwner ? "Pemilik" : "Karyawan"} · {currentUser?.email}
            </AppText>
          </View>
          <Badge label={planLabel} tone={effectivePlan === "free" ? "neutral" : "primary"} size="sm" />
        </View>
      </Card>

      {groups.map((group) => (
        <View key={group.title}>
          <AppText variant="h3" style={{ marginBottom: 10 }}>
            {group.title}
          </AppText>
          <Card padded={false} style={{ paddingHorizontal: 14 }}>
            {group.items.map((item, index) => (
              <ListRow
                key={item.key}
                icon={<IconBox name={item.icon} size={38} iconSize={19} tone={item.tone} />}
                title={item.title}
                subtitle={item.subtitle}
                danger={item.danger}
                last={index === group.items.length - 1}
                showChevron={!item.danger}
                right={
                  item.rightText ? (
                    <Badge
                      label={item.rightText}
                      tone={effectivePlan === "free" ? "neutral" : "primary"}
                      size="sm"
                    />
                  ) : undefined
                }
                onPress={() => {
                  if (item.onPress) item.onPress();
                  else if (item.route) router.push(item.route);
                }}
              />
            ))}
          </Card>
        </View>
      ))}

      {!isOwner ? (
        <Card style={{ gap: 6 }}>
          <AppText variant="smallStrong">Akses karyawan</AppText>
          <AppText variant="caption" color={colors.muted}>
            Sebagai karyawan, Anda dapat mengelola booking, pelanggan, check-out/in, pembayaran, dan
            melihat armada. Omzet, laporan, tim, langganan, dan pengaturan bisnis hanya untuk
            pemilik.
          </AppText>
        </Card>
      ) : null}

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.subtle} align="center">
          RentalKu · Versi demo lokal 1.0
        </AppText>
        <AppText
          variant="caption"
          color={colors.primaryDark}
          align="center"
          onPress={() => setInfoOpen(true)}
          accessibilityRole="button"
        >
          Tentang aplikasi ini
        </AppText>
      </View>

      <ConfirmDialog
        visible={logoutOpen}
        title="Keluar dari akun?"
        message="Data bisnis tetap tersimpan di perangkat ini. Anda dapat masuk kembali kapan saja."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        tone="danger"
        icon="log-out-outline"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout();
        }}
      />

      <BottomSheet
        visible={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Tentang RentalKu"
        subtitle="Aplikasi demo lokal untuk tugas pembelajaran"
        footer={<Button label="Tutup" onPress={() => setInfoOpen(false)} />}
      >
        <AppText variant="small" color={colors.muted}>
          RentalKu membantu pemilik rental mobil mencatat armada, booking, pembayaran, check-out,
          check-in, dan laporan dalam satu aplikasi multi-tenant lokal.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          Semua data disimpan di perangkat memakai AsyncStorage dan tidak dikirim ke server. Peta
          memakai koordinat simulasi pada data contoh; pelacakan GPS nyata membutuhkan perangkat
          pelacak dan server penerima posisi.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          Langganan Pro (Rp99.000/bulan) dan pembayaran pada aplikasi ini hanya simulasi dan tidak
          menagih uang sungguhan.
        </AppText>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
  },
});
