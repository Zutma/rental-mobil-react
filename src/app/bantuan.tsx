import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Divider } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { IconBox, SectionTitle, type IconName } from "@/components/ui/Layout";
import { Screen } from "@/components/ui/Screen";
import { useToast } from "@/components/ui/Toast";
import { colors, radius } from "@/constants/theme";
import { DEMO_PASSWORD } from "@/domain/constants";
import { useApp } from "@/store/AppProvider";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  icon: IconName;
}

const FAQS: FaqItem[] = [
  {
    id: "booking",
    icon: "calendar-outline",
    question: "Bagaimana alur membuat booking baru?",
    answer:
      "Buka tab Booking lalu tekan Buat Booking. Pilih jadwal ambil dan kembali, pilih mobil yang tersedia pada jadwal tersebut, pilih pelanggan (bisa tambah cepat dengan nama dan nomor WA), atur layanan antar-jemput bila perlu, lalu pilih metode pembayaran serta opsi Lunas, DP 50%, atau Bayar Nanti. Setelah disimpan, Anda masuk ke Detail Booking untuk check-out, check-in, pembayaran, dan invoice.",
  },
  {
    id: "bayar",
    icon: "wallet-outline",
    question: "Apa bedanya DP, pelunasan, dan deposit?",
    answer:
      "DP dan pelunasan adalah pembayaran untuk tagihan sewa mobil. Deposit jaminan adalah dana terpisah: dicatat saat diterima, ditahan, dan TIDAK dihitung sebagai pendapatan. Saat check-in, deposit dipakai lebih dulu untuk menutup biaya tambahan (denda telat, km lebih, BBM, kerusakan), lalu sisanya dikembalikan ke pelanggan. Bagian deposit yang terpakai baru dihitung sebagai pendapatan.",
  },
  {
    id: "status",
    icon: "git-branch-outline",
    question: "Kapan status booking berubah?",
    answer:
      "Booking baru berstatus Menunggu Bayar bila memilih Bayar Nanti, atau Akan Datang bila sudah ada DP/pelunasan. Pembayaran pada booking Menunggu Bayar otomatis mengubahnya menjadi Akan Datang. Check-out mengubah status menjadi Sedang Berjalan dan mobil berstatus Disewa. Check-in mengubah status menjadi Selesai dan mobil kembali Tersedia. Pembatalan membuat status Batal dan refund otomatis dicatat.",
  },
  {
    id: "checkin",
    icon: "calculator-outline",
    question: "Bagaimana denda keterlambatan dan km lebih dihitung?",
    answer:
      "Denda telat = 10% dari harga sewa per hari untuk setiap jam keterlambatan (dibulatkan ke atas), maksimal sebesar 1× harga sewa per hari. Km lebih dihitung dari pemakaian di atas 300 km per hari sewa, dengan tarif Rp1.500 per km. Biaya BBM dan kerusakan diisi manual saat check-in. Semua biaya tambahan ditutup dari deposit lebih dulu; bila kurang, kekurangannya masuk ke sisa tagihan booking.",
  },
  {
    id: "checkout",
    icon: "log-out-outline",
    question: "Apa saja yang wajib saat check-out dan check-in?",
    answer:
      "Check-out membutuhkan odometer awal, level BBM, minimal 1 foto kondisi mobil, checklist STNK, kunci, ban serep, dongkrak, dan toolkit yang semuanya dicentang, serta nama penerima sebagai tanda tangan digital. Check-in membutuhkan odometer akhir (tidak boleh lebih kecil dari odometer check-out), BBM kembali, minimal 1 foto, dan biaya tambahan bila ada.",
  },
  {
    id: "peran",
    icon: "people-outline",
    question: "Apa perbedaan akses pemilik dan karyawan?",
    answer:
      "Pemilik memiliki akses penuh: armada, booking, pelanggan, pembayaran, omzet, laporan, tim, langganan, dan pengaturan bisnis. Karyawan dapat mengelola booking, pelanggan, pembayaran, check-out/in, serta melihat armada dan peta, tetapi tidak dapat menambah/mengubah mobil, melihat omzet/laporan, mengelola tim, langganan, maupun pengaturan bisnis.",
  },
  {
    id: "paket",
    icon: "card-outline",
    question: "Apa batasan paket Free dan fitur Pro?",
    answer:
      "Free mendukung maksimal 5 mobil aktif, 1 pengguna (pemilik), lokasi terakhir armada, dan ringkasan laporan. Pro Trial 14 hari dan Pro (Rp99.000/bulan, simulasi) membuka mobil tanpa batas, hingga 5 pengguna tim, live GPS dummy dengan geofence dan riwayat 30 hari, serta laporan lengkap dengan ekspor teks. Pemilik dapat mengatur paket dan Mode Demo di menu Langganan.",
  },
  {
    id: "peta",
    icon: "map-outline",
    question: "Dari mana data lokasi di Peta berasal?",
    answer:
      "Aplikasi ini demo lokal: posisi mobil dibuat secara dummy untuk simulasi live GPS, geofence, dan riwayat 30 hari di paket Pro. Titik lokasi dapat diarahkan ke API tiruan lokal melalui pengaturan EXPO_PUBLIC_TRACKING_API_URL. Pada perangkat native peta memakai react-native-maps; di web ditampilkan peta skematik interaktif. Tombol Buka di Maps membuka tautan Google Maps.",
  },
  {
    id: "lokal",
    icon: "phone-portrait-outline",
    question: "Di mana data saya disimpan?",
    answer:
      "Semua data bisnis, akun, mobil, pelanggan, booking, dan pembayaran disimpan lokal di perangkat menggunakan AsyncStorage. Tidak ada server nyata, tagihan, atau GPS fisik. Untuk kembali ke data contoh Rental Budi, pemilik dapat memakai Mode Demo di halaman Langganan.",
  },
  {
    id: "password",
    icon: "key-outline",
    question: "Bagaimana mengganti kata sandi atau profil?",
    answer:
      "Buka Lainnya lalu Profil Saya untuk mengubah nama, email, nomor WhatsApp, dan kata sandi akun Anda. Pemilik juga dapat mengganti kata sandi dari Pengaturan Bisnis serta mengubah nama bisnis, alamat, kontak, logo, dan master merek/tipe mobil.",
  },
];

const FLOW_STEPS: { title: string; description: string; icon: IconName }[] = [
  {
    title: "Buat booking",
    description: "Pilih jadwal, mobil, pelanggan, lalu opsi DP/Lunas/Bayar Nanti.",
    icon: "calendar-outline",
  },
  {
    title: "Catat pembayaran",
    description: "DP, pelunasan, atau deposit kapan saja dari Detail Booking.",
    icon: "wallet-outline",
  },
  {
    title: "Check-out",
    description: "Catat odometer, BBM, foto, checklist, dan tanda tangan penerima.",
    icon: "log-out-outline",
  },
  {
    title: "Check-in",
    description: "Hitung denda telat, km lebih, BBM, kerusakan, dan kembalikan deposit.",
    icon: "log-in-outline",
  },
  {
    title: "Invoice",
    description: "Salin, bagikan, atau kirim invoice ke pelanggan via WhatsApp.",
    icon: "receipt-outline",
  },
];

export default function BantuanScreen() {
  const { isOwner } = useApp();
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  const copyDemoAccounts = async () => {
    await Clipboard.setStringAsync(
      `Akun demo RentalKu:\nPemilik: budi@rentalbudi.id / ${DEMO_PASSWORD}\nKaryawan: dedi@rentalbudi.id / ${DEMO_PASSWORD}`,
    );
    toast.show("Akun demo disalin.");
  };

  const copyPassword = async () => {
    await Clipboard.setStringAsync(DEMO_PASSWORD);
    toast.show("Kata sandi demo disalin.");
  };

  return (
    <Screen>
      <AppHeader title="Bantuan & Panduan" subtitle="FAQ, alur kerja, dan info demo" />

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
          <IconBox name="help-buoy-outline" size={46} iconSize={23} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h3">Pusat Bantuan RentalKu</AppText>
            <AppText variant="caption" color={colors.muted}>
              Panduan singkat penggunaan aplikasi rental mobil.
            </AppText>
          </View>
        </View>
      </Card>

      <SectionTitle title="Alur kerja rental" />
      <Card style={{ gap: 0 }} padded={false}>
        {FLOW_STEPS.map((step, index) => (
          <View key={step.title} style={styles.stepRowWrap}>
            <View style={styles.stepRow}>
              <View style={styles.stepNum}>
                <AppText variant="tiny" weight="bold" color={colors.primaryDark}>
                  {index + 1}
                </AppText>
              </View>
              <IconBox name={step.icon} size={36} iconSize={18} />
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">{step.title}</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {step.description}
                </AppText>
              </View>
            </View>
            {index < FLOW_STEPS.length - 1 ? <View style={styles.stepDivider} /> : null}
          </View>
        ))}
      </Card>

      <SectionTitle title="Pertanyaan umum" action={`${FAQS.length} topik`} />
      <View style={{ gap: 9 }}>
        {FAQS.map((faq) => {
          const open = openId === faq.id;
          return (
            <Card key={faq.id} style={{ gap: 0, padding: 0 }} padded={false}>
              <Pressable
                onPress={() => setOpenId(open ? null : faq.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityLabel={`${faq.question}, ${open ? "tutup jawaban" : "lihat jawaban"}`}
                style={({ pressed }) => [
                  styles.faqHead,
                  pressed ? { opacity: 0.8 } : null,
                ]}
              >
                <IconBox name={faq.icon} size={36} iconSize={18} tone={open ? "tint" : "neutral"} />
                <AppText variant="smallStrong" style={{ flex: 1 }} color={open ? colors.primaryDark : colors.text}>
                  {faq.question}
                </AppText>
                <Ionicons
                  name={open ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
              {open ? (
                <View style={styles.faqBody}>
                  <AppText variant="small" color={colors.muted}>
                    {faq.answer}
                  </AppText>
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>

      {isOwner ? (
        <View>
          <SectionTitle title="Akun demo & mode presentasi" />
          <Card style={{ gap: 11 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Badge label="Data contoh" tone="primary" size="sm" />
              <Badge label="Lokal" tone="neutral" size="sm" />
            </View>
            <AppText variant="caption" color={colors.muted}>
              Data awal berisi bisnis “Rental Budi” (Pro Trial), 5 mobil, pelanggan, booking, dan
              pembayaran contoh yang tanggalnya relatif terhadap hari ini.
            </AppText>
            <View style={styles.demoAccount}>
              <View style={styles.demoAvatar}>
                <AppText variant="smallStrong" color={colors.primaryDark}>
                  BS
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">Budi Santoso · Pemilik</AppText>
                <AppText variant="caption" color={colors.muted} selectable>
                  budi@rentalbudi.id
                </AppText>
              </View>
            </View>
            <View style={styles.demoAccount}>
              <View style={[styles.demoAvatar, { backgroundColor: colors.infoBg }]}>
                <AppText variant="smallStrong" color={colors.info}>
                  DK
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="smallStrong">Dedi Kurniawan · Karyawan</AppText>
                <AppText variant="caption" color={colors.muted} selectable>
                  dedi@rentalbudi.id
                </AppText>
              </View>
            </View>
            <View style={styles.passwordBox}>
              <View style={{ flex: 1, gap: 1 }}>
                <AppText variant="caption" color={colors.muted}>
                  Kata sandi akun demo
                </AppText>
                <AppText variant="h3" style={{ letterSpacing: 1 }} selectable>
                  {DEMO_PASSWORD}
                </AppText>
              </View>
              <Pressable
                onPress={copyPassword}
                accessibilityRole="button"
                accessibilityLabel="Salin kata sandi demo"
                style={styles.copyIconBtn}
              >
                <Ionicons name="copy-outline" size={18} color={colors.primaryDark} />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", gap: 9 }}>
              <Button
                label="Salin Akun"
                icon="copy-outline"
                variant="outline"
                size="sm"
                style={{ flex: 1 }}
                onPress={copyDemoAccounts}
              />
              <Button
                label="Mode Demo"
                icon="flask-outline"
                variant="secondary"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => router.push("/langganan")}
              />
            </View>
            <Divider />
            <AppText variant="caption" color={colors.muted}>
              Di halaman Langganan, pemilik dapat beralih paket Free, mereset Pro Trial 14 hari, atau
              mengaktifkan Pro (Rp99.000/bulan, simulasi tanpa penagihan nyata).
            </AppText>
          </Card>
        </View>
      ) : (
        <InfoBanner
          tone="neutral"
          icon="people-outline"
          title="Butuh bantuan lain?"
          message="Hubungi pemilik bisnis Anda untuk perubahan paket, data bisnis, atau akses akun. Sebagai karyawan, Anda tetap dapat menggunakan seluruh fitur operasional booking, pelanggan, pembayaran, check-out/in, armada, dan peta."
        />
      )}

      <InfoBanner
        tone="info"
        icon="information-circle-outline"
        title="Catatan versi demo"
        message="RentalKu V1 berjalan lokal tanpa backend, billing nyata, perangkat GPS fisik, atau ekspor PDF. Semua fitur pembayaran dan pelacakan ditujukan untuk simulasi dan presentasi."
      />

      <AppText variant="caption" color={colors.subtle} align="center">
        RentalKu v1.0 · Expo SDK 58 · React Native
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepRowWrap: {
    paddingHorizontal: 14,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 68,
  },
  faqHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  faqBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 2,
  },
  demoAccount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  demoAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  passwordBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.tint,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  copyIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
