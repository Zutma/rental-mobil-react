import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { colors, radius } from "@/constants/theme";
import { PRO_PRICE } from "@/domain/constants";
import { formatRupiah } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

import { AppText } from "./ui/AppText";
import { BottomSheet } from "./ui/BottomSheet";
import { Button } from "./ui/Button";

export function PaywallSheet({
  visible,
  onClose,
  title = "Buka dengan RentalKu Pro",
  message = "Fitur ini tersedia di paket Pro. Upgrade untuk mengelola rental tanpa batas.",
  lockedFeature,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  lockedFeature?: string;
}) {
  const { isOwner } = useApp();

  const goToPlans = () => {
    onClose();
    router.push("/langganan");
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isOwner ? title : "Fitur Khusus Pemilik"}
      subtitle={
        isOwner
          ? `Mulai ${formatRupiah(PRO_PRICE)}/bulan · simulasi tanpa penagihan nyata`
          : "Paket bisnis diatur oleh pemilik"
      }
      maxHeight="78%"
      footer={
        isOwner ? (
          <Button label="Lihat Paket Pro" icon="rocket-outline" onPress={goToPlans} />
        ) : (
          <Button label="Mengerti" onPress={onClose} />
        )
      }
    >
      <View style={styles.hero}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed" size={26} color={colors.primaryDark} />
        </View>
        <AppText variant="body" color={colors.muted} align="center">
          {isOwner
            ? message
            : "Minta pemilik bisnis Anda meng-upgrade paket ke Pro agar fitur ini terbuka untuk semua pengguna."}
        </AppText>
        {lockedFeature ? (
          <View style={styles.featurePill}>
            <Ionicons name="sparkles" size={14} color={colors.primaryDark} />
            <AppText variant="smallStrong" color={colors.primaryDark}>
              {lockedFeature}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.benefits}>
        {[
          "Mobil tanpa batas",
          "Hingga 5 pengguna tim",
          "Live GPS, geofence & riwayat 30 hari",
          "Laporan lengkap + ekspor",
        ].map((item) => (
          <View key={item} style={styles.benefitRow}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <AppText variant="small" style={{ flex: 1 }}>
              {item}
            </AppText>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 6,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  featurePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.full,
    backgroundColor: colors.tint,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  benefits: {
    gap: 9,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    padding: 14,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
