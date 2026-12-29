import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { PaywallSheet } from "@/components/PaywallSheet";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/theme";
import { formatDateShort } from "@/domain/format";
import { countActiveUsers, countPendingInvites, seatsUsed, trialDaysLeft } from "@/domain/plan";
import type { Invite, User } from "@/domain/types";
import { useApp } from "@/store/AppProvider";

export default function TimScreen() {
  const {
    business,
    effectivePlan,
    limits,
    businessUsers,
    businessInvites,
    currentUser,
  } = useApp();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const now = useMemo(() => new Date(), []);

  const owner = businessUsers.find((u) => u.role === "owner");
  const employees = businessUsers
    .filter((u) => u.role === "employee")
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "aktif" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  const pendingInvites = businessInvites.filter(
    (i) => i.status === "pending" && new Date(i.expiresAt).getTime() > now.getTime(),
  );
  const pastInvites = businessInvites
    .filter((i) => i.status !== "pending" || new Date(i.expiresAt).getTime() <= now.getTime())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const activeUsers = countActiveUsers(businessUsers);
  const pendingCount = countPendingInvites(businessInvites, now);
  const used = seatsUsed(businessUsers, businessInvites, now);
  const maxUsers = limits.maxUsers;
  const unlimitedSeats = !Number.isFinite(maxUsers);
  const seatFull = !unlimitedSeats && used >= maxUsers;

  const invite = () => {
    if (seatFull) {
      setPaywallOpen(true);
      return;
    }
    router.push("/tim/undang");
  };

  const seatLabel = unlimitedSeats
    ? `${used} pengguna`
    : effectivePlan === "free"
      ? `${used}/${maxUsers} pengguna`
      : `${used}/${maxUsers} pengguna`;

  const progress = unlimitedSeats ? 0 : Math.min(1, used / maxUsers);

  const planNote = useMemo(() => {
    if (effectivePlan === "free") {
      return "Paket Free hanya untuk 1 pemilik. Upgrade ke Pro untuk mengundang hingga 5 pengguna tim.";
    }
    if (effectivePlan === "trial") {
      const days = trialDaysLeft(business?.trialEndsAt, now);
      return `Pro Trial (${days} hari tersisa) mendukung hingga ${maxUsers} pengguna tim.`;
    }
    return `Paket Pro mendukung hingga ${maxUsers} pengguna aktif dan undangan tertunda.`;
  }, [business?.trialEndsAt, effectivePlan, maxUsers, now]);

  return (
    <OwnerGate title="Tim & Karyawan">
      <Screen
        footer={
          <Button
            label={seatFull ? "Batas Pengguna Penuh · Upgrade ke Pro" : "Undang Karyawan"}
            icon={seatFull ? "rocket-outline" : "person-add-outline"}
            size="lg"
            onPress={invite}
          />
        }
      >
        <AppHeader
          title="Tim & Karyawan"
          subtitle={business?.name ?? "Kelola akses tim"}
          right={
            <Button
              label="Undang"
              icon="person-add-outline"
              size="sm"
              fullWidth={false}
              onPress={invite}
            />
          }
        />

        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <IconBox name="people-outline" size={40} iconSize={20} />
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="title">Kuota pengguna · {seatLabel}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {planNote}
              </AppText>
            </View>
            <Badge
              label={effectivePlan === "trial" ? "Pro Trial" : effectivePlan === "pro" ? "Pro" : "Free"}
              tone={effectivePlan === "free" ? "neutral" : "primary"}
              size="sm"
            />
          </View>
          {!unlimitedSeats ? (
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progress * 100)}%`,
                    backgroundColor: seatFull ? colors.warning : colors.primary,
                  },
                ]}
              />
            </View>
          ) : null}
          <View style={styles.seatStats}>
            <View style={styles.seatStat}>
              <AppText variant="h3">{activeUsers}</AppText>
              <AppText variant="caption" color={colors.muted}>
                pengguna aktif
              </AppText>
            </View>
            <View style={styles.seatDivider} />
            <View style={styles.seatStat}>
              <AppText variant="h3">{pendingCount}</AppText>
              <AppText variant="caption" color={colors.muted}>
                undangan menunggu
              </AppText>
            </View>
            <View style={styles.seatDivider} />
            <View style={styles.seatStat}>
              <AppText variant="h3">{unlimitedSeats ? "∞" : Math.max(0, maxUsers - used)}</AppText>
              <AppText variant="caption" color={colors.muted}>
                sisa kursi
              </AppText>
            </View>
          </View>
        </Card>

        {effectivePlan === "free" ? (
          <InfoBanner
            tone="warning"
            icon="lock-closed-outline"
            title="Paket Free hanya untuk pemilik"
            message="Karyawan yang diundang tidak dapat bergabung atau masuk sampai bisnis upgrade ke Pro."
            right={
              <Button
                label="Upgrade"
                size="sm"
                fullWidth={false}
                onPress={() => router.push("/langganan")}
              />
            }
          />
        ) : null}

        <View>
          <SectionTitle title="Pemilik" />
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Avatar name={owner?.name ?? "Pemilik"} size={46} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="title" numberOfLines={1}>
                  {owner?.name ?? "Pemilik"}
                  {owner?.id === currentUser?.id ? " (Anda)" : ""}
                </AppText>
                <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                  {owner?.email}
                </AppText>
              </View>
              <Badge label="Pemilik" tone="primary" size="sm" />
            </View>
            <AppText variant="caption" color={colors.muted}>
              Akses penuh: armada, booking, pelanggan, laporan, tim, langganan, dan pengaturan bisnis.
            </AppText>
          </Card>
        </View>

        <View>
          <SectionTitle title="Karyawan" action={`${employees.length} akun`} />
          {employees.length === 0 ? (
            <Card>
              <View style={styles.emptyRow}>
                <IconBox name="person-add-outline" size={42} iconSize={20} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="smallStrong">Belum ada karyawan bergabung</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {pendingInvites.length > 0
                      ? "Bagikan kode undangan di bawah agar karyawan dapat membuat akun."
                      : "Undang karyawan untuk membantu mengelola booking, pelanggan, dan check-out/in."}
                  </AppText>
                </View>
              </View>
            </Card>
          ) : (
            <View style={{ gap: 10 }}>
              {employees.map((user) => (
                <EmployeeCard key={user.id} user={user} />
              ))}
            </View>
          )}
        </View>

        {pendingInvites.length > 0 ? (
          <View>
            <SectionTitle title="Undangan menunggu" action={`${pendingInvites.length} kode`} />
            <View style={{ gap: 10 }}>
              {pendingInvites.map((item) => (
                <InviteCard key={item.id} invite={item} />
              ))}
            </View>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 8, paddingHorizontal: 4 }}>
              Kode berlaku 7 hari. Karyawan membuka halaman Gabung dengan kode untuk membuat akun.
              Kode hanya dapat dipakai satu kali.
            </AppText>
          </View>
        ) : null}

        {pastInvites.length > 0 ? (
          <View>
            <SectionTitle title="Riwayat undangan" />
            <Card padded={false} style={{ paddingHorizontal: 14 }}>
              {pastInvites.map((item, index) => {
                const expired =
                  item.status === "pending" && new Date(item.expiresAt).getTime() <= now.getTime();
                const label = item.status === "accepted" ? "Diterima" : expired ? "Kedaluwarsa" : "Dibatalkan";
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.historyRow,
                      index < pastInvites.length - 1 ? styles.rowBorder : null,
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="smallStrong">{item.name || "Undangan karyawan"}</AppText>
                      <AppText variant="caption" color={colors.muted}>
                        {item.contact} · kode {item.code}
                      </AppText>
                    </View>
                    <StatusPill
                      label={label}
                      bg={item.status === "accepted" ? colors.successBg : "#EEF0F2"}
                      fg={item.status === "accepted" ? colors.success : colors.muted}
                      size="sm"
                    />
                  </View>
                );
              })}
            </Card>
          </View>
        ) : null}

        <InfoBanner
          tone="neutral"
          icon="shield-checkmark-outline"
          title="Peran karyawan"
          message="Karyawan dapat mengelola booking, pelanggan, pembayaran, check-out/in, dan melihat armada. Omzet, laporan, tim, langganan, pengaturan bisnis, serta perubahan mobil hanya untuk pemilik."
        />

        <PaywallSheet
          visible={paywallOpen}
          onClose={() => setPaywallOpen(false)}
          title={effectivePlan === "free" ? "Undang Tim dengan Pro" : "Batas Pengguna Pro Penuh"}
          message={
            effectivePlan === "free"
              ? "Paket Free hanya mendukung 1 pengguna (pemilik). Upgrade ke Pro untuk mengundang hingga 4 karyawan."
              : "Paket Pro mendukung 5 pengguna aktif dan undangan tertunda. Batalkan undangan atau nonaktifkan karyawan untuk membebaskan kursi."
          }
          lockedFeature="Hingga 5 pengguna tim"
        />
      </Screen>
    </OwnerGate>
  );
}

function EmployeeCard({ user }: { user: User }) {
  const active = user.status === "aktif";
  return (
    <Card
      onPress={() => router.push(`/tim/${user.id}`)}
      accessibilityLabel={`Karyawan ${user.name}`}
      style={styles.personCard}
    >
      <Avatar name={user.name} size={44} tone={active ? "tint" : "neutral"} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title" numberOfLines={1}>
          {user.name}
        </AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {user.email}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
          <Badge label="Karyawan" tone="info" size="sm" />
          <StatusPill
            label={active ? "Aktif" : "Nonaktif"}
            bg={active ? colors.successBg : "#EEF0F2"}
            fg={active ? colors.success : colors.muted}
            size="sm"
          />
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
    </Card>
  );
}

function InviteCard({ invite }: { invite: Invite }) {
  return (
    <Card
      onPress={() => router.push(`/tim/${invite.id}`)}
      accessibilityLabel={`Undangan ${invite.name ?? invite.contact}`}
      style={{ gap: 10 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
        <IconBox name="mail-unread-outline" size={40} iconSize={19} tone="warning" />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="title" numberOfLines={1}>
            {invite.name || "Undangan karyawan"}
          </AppText>
          <AppText variant="caption" color={colors.muted} numberOfLines={1}>
            {invite.contact}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
      </View>
      <View style={styles.inviteCodeRow}>
        <View style={{ flex: 1, gap: 1 }}>
          <AppText variant="tiny" color={colors.muted}>
            Kode undangan
          </AppText>
          <AppText variant="h2" style={{ letterSpacing: 3 }}>
            {invite.code}
          </AppText>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <StatusPill label="Menunggu" bg={colors.warningBg} fg={colors.warning} size="sm" />
          <AppText variant="tiny" color={colors.subtle}>
            s.d. {formatDateShort(invite.expiresAt)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceWarm,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },
  seatStats: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  seatStat: {
    flex: 1,
    alignItems: "center",
    gap: 1,
  },
  seatDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.borderStrong,
  },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  personCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
  inviteCodeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
