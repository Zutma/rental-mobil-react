import { StyleSheet } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { AppHeader } from "@/components/ui/Header";
import { InfoBanner } from "@/components/ui/InfoBanner";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/theme";

const FAQ = [
  {
    q: "Bagaimana cara membuat booking?",
    a: "Dari Beranda atau tab Booking, tekan tombol tambah. Pilih pelanggan, mobil, dan tanggal sewa. Total tagihan otomatis dihitung dari tarif harian × jumlah hari.",
  },
  {
    q: "Bagaimana mencatat pembayaran?",
    a: "Buka detail booking, lalu tekan Catat Pembayaran. Masukkan nominal yang diterima dan metode pembayaran. Status menjadi Dibayar sebagian jika belum lunas, atau Lunas jika nominal menutup sisa tagihan.",
  },
  {
    q: "Apa itu check-out dan check-in?",
    a: "Check-out menandai mobil sedang disewa (opsional catat odometer dan BBM). Check-in menandai mobil kembali, bisa ditambah biaya tambahan manual jika ada.",
  },
  {
    q: "Apa perbedaan paket Free dan Pro?",
    a: "Free mendukung hingga 5 mobil aktif, 1 pengguna (pemilik), dan laporan ringkasan. Pro Rp99.000/bulan (simulasi) membuka mobil tanpa batas, hingga 5 pengguna, serta laporan rincian dan ekspor teks.",
  },
  {
    q: "Di mana data disimpan?",
    a: "Semua data tersimpan di database Supabase dan tersinkron antar perangkat. Aplikasi membutuhkan koneksi internet untuk membuka dan menyimpan data.",
  },
];

export default function BantuanScreen() {
  return (
    <Screen contentStyle={{ gap: 14 }}>
      <AppHeader title="Bantuan" subtitle="Pertanyaan yang sering diajukan" />

      {FAQ.map((item) => (
        <Card key={item.q} style={styles.card}>
          <AppText variant="title">{item.q}</AppText>
          <AppText variant="small" color={colors.muted}>
            {item.a}
          </AppText>
        </Card>
      ))}

      <InfoBanner
        tone="neutral"
        icon="information-circle-outline"
        message="RentalKu adalah aplikasi pencatatan rental untuk tugas. Paket Pro bersifat simulasi dan tidak ada penagihan nyata."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
  },
});
