# RentalKu — Aplikasi Manajemen Rental Mobil (Demo Lokal)

RentalKu adalah aplikasi mobile multi-tenant untuk pemilik dan karyawan rental mobil. Dibangun dengan **Expo SDK 58 (React Native + Expo Router + TypeScript)** dan mengikuti desain Figma “rental mobil” (latar `#FAF7F2`, aksen oranye `#F47B2E`, font Plus Jakarta Sans).

Versi V1 ini adalah **demo lokal-first**: seluruh data (akun, mobil, pelanggan, booking, pembayaran) disimpan di perangkat lewat AsyncStorage. Tidak ada backend nyata, penagihan asli, perangkat GPS fisik, ekspor PDF, atau marketplace.

Repo: <https://github.com/Zutma/rental-mobil-react>

---

## Akun Demo

Data contoh “Rental Budi” (paket Pro Trial, 5 mobil, 3 pengguna, 8 pelanggan, 9 booking, 17 transaksi pembayaran) dimuat otomatis saat pertama kali dibuka.

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Pemilik (akses penuh) | `budi@rentalbudi.id` | `rentalku123` |
| Karyawan (operasional) | `dedi@rentalbudi.id` | `rentalku123` |

- Undangan karyawan tertunda: **Fajar Nugroho**, kode `849201` (berlaku 7 hari) — dapat digunakan di halaman **Gabung**.
- Kata sandi tersimpan lokal tanpa enkripsi. Jangan gunakan kata sandi akun asli.
- Di halaman **Lainnya → Langganan**, pemilik dapat memakai **Mode Demo** untuk mereset data contoh ke paket Free, Pro Trial 14 hari, atau Pro.

---

## Fitur

### Peran
- **Pemilik** — akses penuh: armada, booking, pelanggan, pembayaran, omzet, laporan, tim, langganan, dan pengaturan bisnis.
- **Karyawan** — operasional saja: booking, pelanggan, pembayaran, check-out/in, invoice; armada hanya baca; tidak dapat membuka omzet, laporan, tim, langganan, maupun pengaturan bisnis (dijaga oleh `OwnerGate` dan `Stack.Protected`).

### Paket (simulasi)
| | Free | Pro Trial (14 hari) / Pro (`Rp99.000`/bulan) |
| --- | --- | --- |
| Mobil aktif | maks. 5 | tanpa batas |
| Pengguna | 1 (pemilik) | hingga 5 total |
| Pelacakan | lokasi terakhir | live GPS dummy, geofence, riwayat 30 hari |
| Laporan | ringkasan | lengkap + ekspor teks |

Aktivasi Pro tidak menagihkan biaya nyata (simulasi demo).

### Modul utama
- **Auth & onboarding**: Onboarding, Masuk (email/nomor WA), Daftar, Lupa Password, Gabung via kode undangan.
- **Setup bisnis 2 langkah**: data bisnis + pilihan paket (Free / Pro Trial).
- **Beranda**: ringkasan KPI, booking hari ini, pengingat dokumen (STNK/pajak/asuransi), aksi cepat check-out/in, notifikasi.
- **Mobil**: daftar dengan pencarian/filter status, detail + dokumen + riwayat booking, tambah/edit (khusus pemilik), arsip/pulihkan, ubah status servis/tersedia. Kuota Free memicu paywall di mobil ke-6.
- **Booking**: daftar dengan filter status (tersinkron ke parameter URL), pencarian, buat booking satu halaman (kalender rentang, pilih mobil dengan ketersediaan, pilih/tambah cepat pelanggan, antar-jemput `Rp100.000`, Transfer/Tunai/QRIS, Lunas/DP 50%/Bayar Nanti, deposit), detail booking dengan timeline & aksi, pembatalan dengan refund otomatis.
- **Check-out & Check-in**: odometer, BBM, foto (min. 1), checklist kelengkapan + tanda tangan penerima; check-in menghitung denda telat (`10%` per jam dibulatkan ke atas, maks. 1× harga sewa harian), km lebih (`>300 km/hari` × `Rp1.500`), biaya BBM/kerusakan manual, penyelesaian deposit.
- **Pembayaran & Invoice**: catat DP/pelunasan/deposit (menolak kelebihan bayar), invoice dengan kop bisnis, rincian biaya, status, daftar pembayaran, ringkasan deposit; salin teks, bagikan, atau kirim via WhatsApp.
- **Pelanggan**: daftar, detail (booking & total belanja), tambah/edit, blacklist.
- **Tim & Karyawan**: kursi terpakai, undang via tautan/kode 6 digit, salin kode, cabut undangan, nonaktifkan/aktifkan karyawan.
- **Peta**: `react-native-maps` di perangkat native (Expo Go), peta skematik interaktif di web, posisi live dummy + geofence + riwayat 30 hari (Pro), tombol “Lokasi Saya” (`expo-location`), tautan Google Maps.
- **Laporan** (pemilik): periode Bulan ini / Bulan lalu / 3 bulan / Tahun ini; ringkasan pendapatan, booking selesai, piutang; laporan lengkap (utilisasi, mobil terlaris, transaksi terbaru) dan ekspor teks dengan Pro.
- **Langganan** (pemilik): kartu paket, perbandingan fitur, aktivasi trial/Pro simulasi, Mode Demo.
- **Pengaturan Bisnis** (pemilik): logo & profil bisnis, ganti password, master data merek & tipe mobil.
- **Profil & Bantuan**: ubah profil & password; FAQ, alur kerja, akun demo.

---

## Menjalankan Aplikasi

Prasyarat: Node.js 20+ dan npm.

```bash
npm install
npx expo start
```

- **Expo Go**: pindai QR dari terminal. `react-native-maps` dan `expo-location` sudah tersedia di Expo Go.
- **Android/iOS**: `npx expo start --android` / `--ios`.
- **Web**: `npx expo start --web` (peta memakai kanvas skematik karena `react-native-maps` tidak mendukung web).
- Izin lokasi (opsional) hanya diminta saat menekan “Lokasi Saya”; izin galeri/kamera untuk foto mobil, logo, dan bukti.

---

## Mock Tracking API (opsional)

Aplikasi menyiapkan `TrackingProvider` (`src/services/tracking.ts`). Tanpa konfigurasi, koordinat dibuat secara dummy di perangkat. Untuk mencoba API tiruan:

```bash
npm run mock-api          # http://localhost:4000
```

Lalu jalankan Expo dengan variabel lingkungan:

```bash
# PowerShell
$env:EXPO_PUBLIC_TRACKING_API_URL="http://localhost:4000"; npx expo start

# bash
EXPO_PUBLIC_TRACKING_API_URL=http://localhost:4000 npx expo start
```

Endpoint (`server/index.mjs`, tanpa dependensi):

| Endpoint | Respons |
| --- | --- |
| `GET /positions` | `TrackingPosition[]` — `{ plate, latitude, longitude, speedKph, updatedAt, online }` |
| `GET /history?carId=car-xpander&days=30` | `{ carId, plate, days, points: [{ latitude, longitude, speedKph, recordedAt, address }] }` |
| `GET /health` | `{ ok: true, service, vehicles, time }` |

Bila API tidak dapat dihubungi, aplikasi otomatis kembali ke simulasi lokal. Data pelat mengikuti seed: `B 1455 TYZ` (Xpander), `B 2210 KJU` (Avanza), `B 8891 WQA` (Brio), `B 1777 RFS` (Innova), `B 1234 ABC` (Xenia).

Catatan pengembangan: untuk pelacakan nyata di masa depan dibutuhkan perangkat GPS kendaraan (OBD-II atau kabel + kartu SIM) yang mengirim data ke server seperti Traccar; antarmuka `TrackingProvider` sudah disiapkan agar tampilan tidak perlu diubah.

---

## Aturan Bisnis Utama

- **Status mobil**: `Tersedia`, `Disewa`, `Servis`, `Arsip`. Mobil berstatus Servis/Arsip tidak dapat dibooking; arsip tidak dihitung kuota.
- **Status booking**: `Menunggu Bayar` → `Akan Datang` → `Sedang Berjalan` → `Selesai`; atau `Batal`.
- **Status pembayaran** (turunan): `Belum Bayar`, `DP`, `Lunas`, `Refund`.
- **Harga**: `durasi hari × harga/hari` (hari dihitung dari rentang tanggal; 1 jam dianggap 1 hari) + antar-jemput `Rp100.000` bila dipilih.
- **Deposit**: diterima terpisah, ditahan, **tidak** dihitung pendapatan. Saat check-in, deposit menutup biaya tambahan lebih dulu; sisanya dikembalikan. Bagian deposit yang terpakai menjadi pendapatan/pelunasan.
- **Keterlambatan**: `min(harga/hari, ceil(jam telat) × 10% × harga/hari)`.
- **Km lebih**: kelebihan di atas `300 km × hari sewa`, tarif `Rp1.500/km`.
- **Pembatalan**: refund dicatat sebesar dana bersih yang telah diterima.
- **Pendapatan laporan**: DP + pelunasan dalam periode + deposit terpakai (saat check-in) − refund. Piutang = sisa tagihan booking non-batal.
- **Kuota Free**: maks. 5 mobil aktif dan 1 pengguna; menurunkan paket ke Free menonaktifkan karyawan dan mencabut undangan tertunda.

---

## Struktur Proyek

```
src/
  app/                 Rute Expo Router (auth, setup, tabs, detail & form)
  components/          Komponen bersama (BookingCard, CarPhoto, PaywallSheet, OwnerGate, peta)
  components/ui/       Kit UI (Button, Card, Input, BottomSheet, Chips, Calendar, dll.)
  constants/           Token warna, font, radius, aset gambar
  data/                Seed “Rental Budi” & persistensi AsyncStorage
  domain/              Tipe & logika bisnis murni (+ unit test)
  features/            Form & komponen per modul (fleet, customers, bookings)
  hooks/               useTracking
  services/            TrackingProvider (dummy lokal + mock API)
  store/               AppProvider (state, aksi, selektor) & tipe input
server/index.mjs       Mock Tracking API (Node, tanpa dependensi)
spec/                  Spesifikasi V1
tasks/                 Rencana & checklist implementasi
```

---

## QA & Pengujian

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm test               # jest (domain, seed, reports, tracking)
npx expo-doctor        # pemeriksaan dependensi & konfigurasi
```

Status terakhir: typecheck bersih, lint bersih, **37 test lulus** (7 suite), `expo-doctor` 20/20 pemeriksaan lulus, dan `npx expo export --platform web` berhasil.

Cakupan test: aturan booking & ketersediaan mobil, harga & biaya check-in, paket & kuota, format Rupiah/tanggal/telepon/WhatsApp, laporan (pendapatan, piutang, utilisasi, mobil terlaris, ekspor teks), seed data, serta simulasi pelacakan lokal.

### Build dengan EAS (opsional)

```bash
npx eas-cli@latest build --profile preview
```

Folder `ios/` dan `android/` tidak di-commit (Continuous Native Generation); konfigurasi native ada di `app.json`.

---

## Batasan Versi Demo

- Data hanya tersimpan di perangkat/browser yang dipakai; tidak ada sinkronisasi server.
- Pembayaran, langganan Pro, live GPS, dan geofence adalah simulasi.
- Ekspor laporan dan invoice berupa teks (salin/bagikan/WhatsApp), bukan PDF.
- Peta native membutuhkan koneksi untuk ubin peta; di web ditampilkan peta skematik.
- Foto contoh memakai placeholder `sample://…`; foto asli dipilih dari galeri/kamera perangkat.
