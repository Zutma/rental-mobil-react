import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { OwnerGate } from "@/components/OwnerGate";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusPill } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, ListRow } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { formatDateShort, formatDateTime, formatPhone, whatsappLink } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

export default function TimDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    businessUsers,
    businessInvites,
    businessBookings,
    currentUser,
    revokeInvite,
    setUserStatus,
  } = useApp();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const now = new Date();

  const user = businessUsers.find((u) => u.id === id);
  const invite = businessInvites.find((i) => i.id === id);

  if (!user && !invite) {
    return (
      <OwnerGate title="Detail Tim">
        <Screen>
          <AppHeader title="Detail Tim" />
          <EmptyState
            icon="people-outline"
            title="Data tidak ditemukan"
            description="Akun atau undangan ini tidak tersedia di bisnis Anda."
            actionLabel="Kembali ke Tim"
            onAction={() => router.replace("/tim")}
          />
        </Screen>
      </OwnerGate>
    );
  }

  if (invite) {
    const expired = invite.status === "pending" && new Date(invite.expiresAt).getTime() <= now.getTime();
    const statusLabel =
      invite.status === "accepted"
        ? "Sudah diterima"
        : invite.status === "revoked"
          ? "Dibatalkan"
          : expired
            ? "Kedaluwarsa"
            : "Menunggu diterima";
    const tone: "success" | "danger" | "warning" | "neutral" =
      invite.status === "accepted"
        ? "success"
        : invite.status === "revoked"
          ? "danger"
          : expired
            ? "neutral"
            : "warning";

    const copyCode = async () => {
      await Clipboard.setStringAsync(invite.code);
      setCopied(true);
      toast.show("Kode undangan disalin.");
      setTimeout(() => setCopied(false), 2000);
    };

    const handleRevoke = () => {
      setRevokeOpen(false);
      const result = revokeInvite(invite.id);
      if (!result.ok) {
        toast.show(result.error ?? "Gagal membatalkan undangan.", "error");
        return;
      }
      toast.show("Undangan dibatalkan.");
      router.back();
    };

    return (
      <OwnerGate title="Detail Undangan">
        <Screen
          footer={
            invite.status === "pending" ? (
              <Button
                label={copied ? "Kode Tersalin" : "Salin Kode Undangan"}
                icon={copied ? "checkmark-circle-outline" : "copy-outline"}
                size="lg"
                onPress={copyCode}
              />
            ) : undefined
          }
        >
          <AppHeader title="Detail Undangan" subtitle={invite.name || "Undangan karyawan"} />

          <Card style={{ alignItems: "center", gap: 10, paddingVertical: 20 }}>
            <View style={styles.avatarCircle}>
              <Ionicons name="mail-unread-outline" size={28} color={colors.primaryDark} />
            </View>
            <AppText variant="h2" align="center">
              {invite.name || "Undangan karyawan"}
            </AppText>
            <AppText variant="small" color={colors.muted}>
              {invite.contact}
            </AppText>
            <StatusPill
              label={statusLabel}
              bg={
                tone === "success"
                  ? colors.successBg
                  : tone === "warning"
                    ? colors.warningBg
                    : tone === "danger"
                      ? colors.dangerBg
                      : "#EEF0F2"
              }
              fg={
                tone === "success"
                  ? colors.success
                  : tone === "warning"
                    ? colors.warning
                    : tone === "danger"
                      ? colors.danger
                      : colors.muted
              }
            />
            {invite.status === "pending" && !expired ? (
              <View style={styles.codeBox}>
                <AppText variant="tiny" color={colors.muted}>
                  KODE UNDANGAN
                </AppText>
                <AppText variant="display" style={{ letterSpacing: 6 }} selectable>
                  {invite.code}
                </AppText>
              </View>
            ) : null}
          </Card>

          <Card padded={false} style={{ paddingHorizontal: 14 }}>
            <InfoRow label="Peran" value="Karyawan" />
            <InfoRow label="Dibuat" value={formatDateTime(invite.createdAt)} />
            <InfoRow label="Berlaku sampai" value={formatDateTime(invite.expiresAt)} />
            <InfoRow
              label="Status"
              value={statusLabel}
              last
            />
          </Card>

          {invite.status === "pending" ? (
            <Card style={{ gap: 10 }}>
              <AppText variant="h3">Batalkan undangan</AppText>
              <AppText variant="caption" color={colors.muted}>
                Setelah dibatalkan, kode tidak dapat dipakai lagi dan kursi pengguna dibebaskan.
              </AppText>
              <Button
                label="Batalkan Undangan"
                variant="danger"
                size="sm"
                icon="close-circle-outline"
                onPress={() => setRevokeOpen(true)}
              />
            </Card>
          ) : null}

          <InfoBanner
            tone="neutral"
            icon="information-circle-outline"
            message="Minta karyawan membuka menu Gabung dengan kode lalu melengkapi data akun. Setelah bergabung, akun muncul di daftar karyawan."
          />

          <ConfirmDialog
            visible={revokeOpen}
            title="Batalkan undangan ini?"
            message={`Kode ${invite.code} tidak akan bisa dipakai lagi. Anda dapat membuat undangan baru kapan saja.`}
            confirmLabel="Ya, Batalkan"
            tone="danger"
            icon="close-circle-outline"
            onCancel={() => setRevokeOpen(false)}
            onConfirm={handleRevoke}
          />
        </Screen>
      </OwnerGate>
    );
  }

  const target = user!;
  const isSelf = target.id === currentUser?.id;
  const isEmployee = target.role === "employee";
  const active = target.status === "aktif";
  const createdBookings = businessBookings.filter((b) => b.createdBy === target.id);
  const activeCreated = createdBookings.filter((b) =>
    ["menunggu_bayar", "akan_datang", "sedang_berjalan"].includes(b.status),
  );

  const openWhatsApp = () => {
    void Linking.openURL(
      whatsappLink(target.phone, `Halo ${target.name}, ini terkait operasional tim.`),
    ).catch(() => toast.show("WhatsApp tidak dapat dibuka di perangkat ini.", "error"));
  };

  const handleToggle = () => {
    setConfirmOpen(false);
    const nextStatus = active ? "nonaktif" : "aktif";
    const result = setUserStatus(target.id, nextStatus);
    if (!result.ok) {
      toast.show(result.error ?? "Gagal mengubah status akun.", "error");
      return;
    }
    toast.show(
      nextStatus === "aktif"
        ? `${target.name} diaktifkan kembali.`
        : `${target.name} dinonaktifkan dan tidak dapat masuk.`,
    );
  };

  return (
    <OwnerGate title="Detail Karyawan">
      <Screen>
        <AppHeader title="Detail Karyawan" subtitle={target.name} />

        <Card style={{ alignItems: "center", gap: 8, paddingVertical: 20 }}>
          <Avatar name={target.name} size={72} tone={active ? "tint" : "neutral"} />
          <AppText variant="h2" align="center">
            {target.name}
            {isSelf ? " (Anda)" : ""}
          </AppText>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Badge label={target.role === "owner" ? "Pemilik" : "Karyawan"} tone={target.role === "owner" ? "primary" : "info"} size="sm" />
            <StatusPill
              label={active ? "Aktif" : "Nonaktif"}
              bg={active ? colors.successBg : "#EEF0F2"}
              fg={active ? colors.success : colors.muted}
              size="sm"
            />
          </View>
          {isEmployee ? (
            <Pressable
              onPress={openWhatsApp}
              accessibilityRole="button"
              accessibilityLabel={`Chat WhatsApp ${target.name}`}
              style={({ pressed }) => [styles.waBtn, pressed ? { opacity: 0.8 } : null]}
            >
              <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
              <AppText variant="smallStrong" color="#FFFFFF">
                Hubungi via WhatsApp
              </AppText>
            </Pressable>
          ) : null}
        </Card>

        {!active && isEmployee ? (
          <InfoBanner
            tone="warning"
            icon="lock-closed-outline"
            title="Akun nonaktif"
            message="Karyawan ini tidak dapat masuk ke aplikasi. Data dan riwayat booking yang pernah dibuat tetap tersimpan."
          />
        ) : null}

        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          <InfoRow label="Email" value={target.email} />
          <InfoRow label="Nomor WhatsApp" value={formatPhone(target.phone)} />
          <InfoRow label="Bergabung" value={formatDateShort(target.createdAt)} last />
        </Card>

        {isEmployee ? (
          <View style={styles.statRow}>
            <Card style={styles.statCard}>
              <AppText variant="caption" color={colors.muted}>
                Booking dibuat
              </AppText>
              <AppText variant="h2">{createdBookings.length}</AppText>
            </Card>
            <Card style={styles.statCard}>
              <AppText variant="caption" color={colors.muted}>
                Booking aktif
              </AppText>
              <AppText variant="h2" color={activeCreated.length > 0 ? colors.info : colors.text}>
                {activeCreated.length}
              </AppText>
            </Card>
          </View>
        ) : null}

        {isEmployee ? (
          <Card style={{ gap: 10 }}>
            <IconBox
              name={active ? "pause-circle-outline" : "play-circle-outline"}
              size={36}
              iconSize={19}
              tone={active ? "warning" : "success"}
            />
            <AppText variant="h3">{active ? "Nonaktifkan akun" : "Aktifkan kembali akun"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {active
                ? "Karyawan tidak dapat masuk sampai akun diaktifkan kembali. Kursi pengguna dibebaskan selama nonaktif."
                : "Mengaktifkan kembali membutuhkan satu kursi pengguna yang tersedia sesuai paket bisnis."}
            </AppText>
            <Button
              label={active ? "Nonaktifkan Karyawan" : "Aktifkan Kembali"}
              variant={active ? "danger" : "primary"}
              size="sm"
              icon={active ? "pause-circle-outline" : "play-circle-outline"}
              onPress={() => setConfirmOpen(true)}
            />
          </Card>
        ) : (
          <InfoBanner
            tone="neutral"
            icon="shield-checkmark-outline"
            message="Akun pemilik memiliki akses penuh dan tidak dapat dinonaktifkan atau diubah perannya."
          />
        )}

        <Card padded={false} style={{ paddingHorizontal: 14 }}>
          <ListRow
            icon={<IconBox name="shield-checkmark-outline" size={36} iconSize={18} />}
            title="Hak akses karyawan"
            subtitle="Booking, pelanggan, pembayaran, check-out/in, lihat armada. Tanpa omzet, laporan, tim, langganan, dan pengaturan bisnis."
            last
          />
        </Card>

        <ConfirmDialog
          visible={confirmOpen}
          title={active ? "Nonaktifkan akun karyawan?" : "Aktifkan kembali akun?"}
          message={
            active
              ? `${target.name} tidak akan bisa masuk ke aplikasi sampai akun diaktifkan kembali.`
              : `${target.name} akan bisa masuk kembali dengan kata sandi yang sama.`
          }
          confirmLabel={active ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
          tone={active ? "danger" : "primary"}
          icon={active ? "pause-circle-outline" : "play-circle-outline"}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleToggle}
        />
      </Screen>
    </OwnerGate>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last ? null : styles.infoRowBorder]}>
      <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant="smallStrong" style={{ flex: 1.4, textAlign: "right" }} numberOfLines={2}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  waBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#1FA855",
    paddingHorizontal: 16,
    height: 40,
    borderRadius: radius.full,
    marginTop: 4,
  },
  codeBox: {
    width: "100%",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 14,
    marginTop: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    gap: 4,
  },
});
