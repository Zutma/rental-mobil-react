import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { BusinessLogo } from "@/components/ui/Avatar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { PRO_PRICE, TRIAL_DAYS } from "@/domain/constants";
import { formatRupiah } from "@/domain/format";
import { useApp } from "@/store/AppProvider";

import { useSetupDraft } from "./_layout";

const FREE_FEATURES = [
  "Maksimal 5 mobil aktif",
  "1 pengguna (hanya pemilik)",
  "Peta lokasi terakhir armada",
  "Laporan ringkasan bulanan",
];

const PRO_FEATURES = [
  "Mobil tanpa batas",
  "Hingga 5 pengguna (pemilik + 4 karyawan)",
  "Live GPS, geofence, dan riwayat 30 hari",
  "Laporan lengkap + ekspor",
];

export default function SetupPlanScreen() {
  const { business, setBusiness, plan, setPlan } = useSetupDraft();
  const { setupBusiness } = useApp();
  const toast = useToast();
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [termsOpen, setTermsOpen] = useState(false);

  const submit = () => {
    setError("");
    if (!agree) {
      setError("Centang persetujuan Syarat & Ketentuan untuk melanjutkan.");
      return;
    }
    if (!business.name.trim()) {
      setError("Data bisnis belum lengkap. Kembali ke langkah 1.");
      return;
    }
    const result = setupBusiness(business, plan);
    if (!result.ok) {
      setError(result.error ?? "Gagal membuat bisnis.");
      toast.show(result.error ?? "Gagal membuat bisnis.", "error");
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={plan === "trial" ? `Mulai Pro Trial ${TRIAL_DAYS} Hari` : "Mulai dengan Paket Free"}
          size="lg"
          iconRight="arrow-forward"
          onPress={submit}
        />
      }
    >
      <AppHeader
        title="Pilih Paket"
        subtitle="Langkah 2 dari 2 · Bisa diubah kapan saja di menu Langganan"
        onBack={() => {
          setBusiness(business);
          if (router.canGoBack()) router.back();
          else router.replace("/setup");
        }}
      />

      <Card style={{ gap: 10 }}>
        <View style={styles.bizRow}>
          <BusinessLogo uri={business.logoUri} size={48} />
          <View style={{ flex: 1 }}>
            <AppText variant="title">{business.name || "Bisnis Anda"}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {business.city || "Kota"} · {business.whatsapp || "WhatsApp belum diisi"}
            </AppText>
          </View>
          <Pressable
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace("/setup");
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ubah data bisnis"
          >
            <AppText variant="smallStrong" color={colors.primaryDark}>
              Ubah
            </AppText>
          </Pressable>
        </View>
      </Card>

      <Pressable
        onPress={() => setPlan("trial")}
        accessibilityRole="radio"
        accessibilityState={{ selected: plan === "trial" }}
        accessibilityLabel="Pilih Pro Trial 14 hari"
      >
        <Card
          style={[
            styles.planCard,
            plan === "trial" ? styles.planActive : null,
          ]}
        >
          <View style={styles.planHead}>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <AppText variant="h3">Pro Trial</AppText>
                <View style={styles.recommended}>
                  <AppText variant="tiny" weight="semibold" color={colors.primaryDark}>
                    DIREKOMENDASIKAN
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" color={colors.primaryDark} style={{ marginTop: 2 }}>
                Gratis {TRIAL_DAYS} hari · semua fitur Pro terbuka
              </AppText>
            </View>
            <View style={[styles.radio, plan === "trial" ? styles.radioActive : null]}>
              {plan === "trial" ? <View style={styles.radioDot} /> : null}
            </View>
          </View>
          <View style={{ gap: 7, marginTop: 12 }}>
            {PRO_FEATURES.map((item) => (
              <View key={item} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={17} color={colors.success} />
                <AppText variant="small" style={{ flex: 1 }}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 12 }}>
            Setelah {TRIAL_DAYS} hari berakhir, bisnis otomatis kembali ke paket Free bila tidak
            berlangganan. Harga Pro {formatRupiah(PRO_PRICE)}/bulan (simulasi).
          </AppText>
        </Card>
      </Pressable>

      <Pressable
        onPress={() => setPlan("free")}
        accessibilityRole="radio"
        accessibilityState={{ selected: plan === "free" }}
        accessibilityLabel="Pilih paket Free"
      >
        <Card style={[styles.planCard, plan === "free" ? styles.planActive : null]}>
          <View style={styles.planHead}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3">Free</AppText>
              <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                Gratis selamanya untuk rental kecil
              </AppText>
            </View>
            <View style={[styles.radio, plan === "free" ? styles.radioActive : null]}>
              {plan === "free" ? <View style={styles.radioDot} /> : null}
            </View>
          </View>
          <View style={{ gap: 7, marginTop: 12 }}>
            {FREE_FEATURES.map((item) => (
              <View key={item} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={17} color={colors.muted} />
                <AppText variant="small" style={{ flex: 1 }}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
        </Card>
      </Pressable>

      <InfoBanner
        tone="neutral"
        icon="shield-checkmark-outline"
        message="Semua fitur berjalan lokal di perangkat ini. Tidak ada penagihan uang sungguhan pada versi demo."
      />

      <Card>
        <Checkbox
          checked={agree}
          onChange={(value) => {
            setAgree(value);
            setError("");
          }}
          label={
            <AppText variant="small" color={colors.muted}>
              Saya menyetujui{" "}
              <AppText
                variant="smallStrong"
                color={colors.primaryDark}
                onPress={() => setTermsOpen(true)}
              >
                Syarat & Ketentuan
              </AppText>{" "}
              RentalKu dan memahami bahwa data disimpan lokal di perangkat ini.
            </AppText>
          }
        />
        {error ? (
          <AppText variant="caption" color={colors.danger} style={{ marginTop: 8, marginLeft: 32 }}>
            {error}
          </AppText>
        ) : null}
      </Card>

      <BottomSheet
        visible={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Syarat & Ketentuan (Ringkasan Demo)"
        subtitle="Versi simulasi untuk tugas pembelajaran"
        footer={<Button label="Saya Mengerti" onPress={() => setTermsOpen(false)} />}
      >
        <AppText variant="small" color={colors.muted}>
          RentalKu versi ini adalah aplikasi simulasi lokal untuk mengelola bisnis rental mobil.
          Data disimpan di perangkat Anda dan tidak dikirim ke server mana pun.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          1. Paket Pro Trial berlaku {TRIAL_DAYS} hari sejak bisnis dibuat. Setelah berakhir, paket
          efektif kembali ke Free: maksimal 5 mobil aktif dan 1 pengguna.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          2. Langganan Pro sebesar {formatRupiah(PRO_PRICE)}/bulan hanya simulasi dan tidak menagih
          uang sungguhan.
        </AppText>
        <AppText variant="small" color={colors.muted}>
          3. Pemilik bertanggung jawab atas kebenaran data kendaraan, pelanggan, harga sewa,
          deposit, dan pembayaran yang dicatat.
        </AppText>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bizRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  planCard: {
    gap: 0,
  },
  planActive: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: "#FFFCF9",
  },
  planHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  recommended: {
    backgroundColor: colors.tint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  radioActive: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
});
