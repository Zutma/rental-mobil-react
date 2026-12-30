# RentalKu — Aplikasi Pencatatan Rental Mobil

RentalKu adalah aplikasi mobile (Expo SDK 58, React Native, Expo Router, TypeScript) untuk mencatat hal-hal utama sebuah rental mobil: **siapa menyewa mobil apa, kapan, dan sudah dibayar berapa**. Aplikasi ini juga menyediakan **versi Free dan berbayar (Pro)** sebagai bagian dari tugas.

Versi ini memakai **Supabase** (PostgreSQL + Auth) sebagai backend. Data bisnis tersinkron antar perangkat dan dilindungi Row Level Security (RLS) per bisnis. Tidak ada GPS atau penagihan nyata.

Repo: <https://github.com/Zutma/rental-mobil-react>

---

## Persiapan Supabase

1. Buat project gratis di <https://supabase.com>.
2. Buka **SQL Editor**, jalankan seluruh isi `supabase/schema.sql`, lalu jalankan `supabase/seed.sql`.
3. Salin **Project URL** dan kunci publik project: di dashboard baru klik **Connect → Publishable key** (format `sb_publishable_...`), atau di **Project Settings → API** salin **anon public key**.
4. Salin `.env.example` menjadi `.env`, lalu isi:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   ```
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` menerima **Publishable key** baru maupun **anon public key** lama. Jangan pernah memakai `secret`/`service_role` key di aplikasi.
5. (Opsional) Di **Authentication → Providers → Email**, matikan **Confirm email**. Akun demo dan karyawan yang dibuat lewat aplikasi sudah otomatis terkonfirmasi.
6. Jalankan ulang dev server setelah mengubah `.env`.

> Project Supabase gratis bisa di-pause setelah beberapa hari tidak aktif; buka dashboard Supabase untuk mengaktifkannya kembali. Aplikasi membutuhkan koneksi internet.

---

## Akun Demo

Data contoh **Rental Budi** (paket Pro, 5 mobil, 3 pengguna, 8 pelanggan, 9 booking, 11 pembayaran) dibuat oleh `supabase/seed.sql`.

| Peran | Email | Nomor HP | Kata sandi |
| --- | --- | --- | --- |
| Pemilik (akses penuh) | `budi@rentalbudi.id` | `081234567890` | `rentalku123` |
| Karyawan (operasional) | `dedi@rentalbudi.id` | `081298765432` | `rentalku123` |
| Karyawan (operasional) | `rina@rentalbudi.id` | `081377788899` | `rentalku123` |

- Halaman **Masuk** menyediakan tombol masuk cepat untuk pemilik dan karyawan.
- Login bisa memakai email atau nomor HP + kata sandi (Supabase Auth).
- Di **Lainnya → Pengaturan Bisnis**, pemilik dapat menekan **Kembalikan Data Demo** untuk mereset seluruh data dan akun demo ke kondisi awal Rental Budi (paket Pro).

---

## Paket Free vs Pro

| | Free | Pro (`Rp99.000`/bulan, simulasi) |
| --- | --- | --- |
| Mobil aktif | maks. 5 | tanpa batas |
| Pengguna | 1 (pemilik saja) | maks. 5 (pemilik + 4 karyawan) |
| Laporan bulanan | ringkasan (pendapatan, booking selesai, piutang, utilisasi) | ringkasan + rincian (mobil terlaris, transaksi terbaru) + ekspor teks |

- Tidak ada masa trial. Perubahan paket dilakukan di **Lainnya → Langganan** melalui tombol **Aktifkan Pro (simulasi)** dan **Kembali ke Free (demo)**.
- Paywall muncul saat: menambah mobil ke-6 di Free, menambah karyawan saat Free atau kuota pengguna penuh, serta membuka rincian/ekspor laporan di Free.
- Turun ke Free ditolak jika masih ada lebih dari 5 mobil aktif; jika berhasil, karyawan dinonaktifkan.

---

## Fitur

### Peran
- **Pemilik** — akses penuh ke semua menu, termasuk laporan, tim, langganan, dan pengaturan bisnis.
- **Karyawan** — operasional: booking, mobil (lihat), pelanggan, pembayaran, check-out/in, invoice. Menu pemilik dijaga oleh `OwnerGate`.

### Navigasi 5 tab
- **Beranda**: sapaan, booking hari ini, booking aktif, mobil sedang disewa, uang masuk bulan ini (khusus pemilik), tombol utama **Buat Booking**, daftar booking hari ini.
- **Booking**: daftar dengan filter Semua / Berjalan / Akan Datang / Selesai / Batal dan kartu ringkas berisi status bayar.
- **Mobil**: daftar dengan filter status dan foto opsional, kuota Free, tombol tambah (memicu paywall bila kuota penuh).
- **Pelanggan**: pencarian, filter Semua / Aktif / Blacklist, tambah pelanggan, detail berisi riwayat booking dan tombol Buat Booking.
- **Lainnya**: Profil Saya, Pengaturan Bisnis (pemilik), Tim (pemilik), Laporan Bulanan (pemilik), Langganan, Bantuan, dan Keluar.

### Alur utama
- **Buat Booking**: pilih pelanggan (bisa tambah cepat nama + nomor HP), pilih mobil yang tersedia pada jadwal (servis/arsip/overlap dinonaktifkan), pilih rentang tanggal (jam ambil & kembali 09.00 WIB), total dihitung otomatis, lalu simpan. Tidak ada langkah pembayaran saat membuat booking.
- **Detail Booking**: informasi pelanggan, mobil, jadwal, kartu **Tagihan & Pembayaran** berisi Total tagihan, Sudah dibayar, dan Sisa tagihan; tombol utama **Catat Pembayaran** selalu terlihat selama masih ada sisa tagihan (berubah menjadi status Lunas bila sudah lunas). Riwayat pembayaran selalu tampil tanpa dilipat. Tombol **Lihat Invoice** dan **Batalkan Booking** (untuk status Akan Datang) langsung terlihat, serta satu tombol utama sesuai status (Check-out / Check-in / Lihat Invoice).
- **Check-out / Check-in ringan**: odometer (opsional), BBM (stepper 0–100%), catatan, dan biaya tambahan manual khusus check-in. Tanpa foto wajib, checklist, tanda tangan, atau denda otomatis.
- **Pembayaran**: tekan **Catat Pembayaran** di detail booking, lalu isi nominal (tersedia tombol cepat **Bayar 50%** dan **Bayar Lunas**), metode (transfer/tunai/qris), dan catatan. Status berubah menjadi **Dibayar sebagian** atau **Lunas**; kelebihan bayar ditolak.
- **Invoice**: satu halaman berisi kop bisnis, pelanggan, mobil, rincian tagihan, status, dan riwayat pembayaran; tombol **Salin** dan **Kirim WhatsApp**.
- **Pembatalan**: hanya untuk booking Akan Datang; dana yang sudah masuk otomatis dicatat sebagai **Pengembalian dana** (label UI: “Dana dikembalikan”).
- **Mobil**: tambah/edit (foto opsional, merek, model, pelat, tarif/hari), ubah status servis/tersedia, arsip/pulihkan (diblokir bila ada booking aktif).
- **Tim**: pemilik menambah karyawan langsung (nama, email, kata sandi minimal 6 karakter), serta mengaktifkan/menonaktifkan karyawan.
- **Laporan bulanan**: navigasi bulan, KPI (pendapatan, booking selesai, piutang, utilisasi armada); Pro membuka mobil terlaris, transaksi terbaru, dan **Salin Laporan**.
- **Profil**: ubah nama/email/telepon dan ganti kata sandi.
- **Pengaturan Bisnis**: identitas bisnis (nama, kota, alamat, kode pos, WhatsApp, email) dan reset data demo.

---

## Menjalankan Aplikasi

Prasyarat: Node.js 20+, npm, dan project Supabase yang sudah diisi skema + seed di atas.

```bash
npm install
npx expo start
```

- Pastikan file `.env` sudah berisi `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Bila belum, halaman Masuk menampilkan pesan cara konfigurasi.
- **Expo Go**: pindai QR dari terminal.
- **Android/iOS**: `npx expo start --android` / `npx expo start --ios`.
- **Web**: `npx expo start --web`.
- Izin galeri/kamera hanya dipakai untuk foto mobil (opsional).
- Tarik ke bawah di layar tab utama untuk menyegarkan data dari server.

---

## Aturan Bisnis

- **Status mobil**: `Tersedia`, `Disewa`, `Servis`, `Arsip`. Mobil Servis/Arsip tidak dapat dibooking; mobil Arsip tidak dihitung kuota.
- **Status booking**: `Akan Datang` → `Sedang Berjalan` → `Selesai`; atau `Batal` (hanya dari Akan Datang). Booking baru selalu berstatus Akan Datang.
- **Status pembayaran** (turunan): `Belum dibayar`, `Dibayar sebagian`, `Lunas`, `Dana dikembalikan`. Jenis transaksi internal (`dp`, `pelunasan`, `refund`) ditampilkan sebagai “Pembayaran awal”, “Pelunasan”, dan “Dana dikembalikan”.
- **Harga**: `jumlah hari × tarif per hari`, dibulatkan dari selisih tanggal (minimal 1 hari).
- **Biaya tambahan**: hanya diisi manual saat check-in, ditambahkan ke tagihan.
- **Pendapatan**: Pembayaran awal + pelunasan − pengembalian dana dalam periode. Piutang = sisa tagihan booking non-batal.
- **Pembatalan**: dana bersih yang sudah diterima otomatis dicatat sebagai pengembalian dana.
- **Ketersediaan mobil**: mobil Servis/Arsip atau yang overlap dengan booking Akan Datang/Sedang Berjalan tidak dapat dipilih.
- **Backend**: seluruh aturan bisnis, kuota paket, validasi pembayaran, ketersediaan mobil, dan reset demo dijalankan lewat fungsi RPC Supabase (`SECURITY DEFINER`). Tabel hanya bisa dibaca lewat RLS sesuai `business_id`; penulisan langsung dari klien ditutup. Data demo memakai UUID tetap dan sandi di-hash bcrypt di Supabase Auth.

---

## Struktur Proyek

```
src/
  app/                 Rute Expo Router (auth, tabs, booking, checkout/checkin, invoice, dll.)
  components/          Komponen bersama (BookingCard, CarPhoto, PaywallSheet, OwnerGate)
  components/ui/       Kit UI (Button, Card, Input, BottomSheet, Calendar, Toast, Pull-to-refresh, dll.)
  constants/           Token warna, font, radius, aset gambar
  data/                Seed lokal “Rental Budi” untuk unit test + fixture
  domain/              Tipe & logika bisnis murni (+ unit test)
  features/            Form & komponen per modul (fleet, customers, bookings)
  services/            Klien Supabase, pesan error ramah, mapper baris ↔ domain
  store/               AppProvider (sesi Supabase, state, aksi async) & tipe input
supabase/
  schema.sql           Tabel, RLS, helper, seluruh RPC bisnis, data demo
  seed.sql             Pemanggilan data contoh Rental Budi (pro)
spec/                  Spesifikasi ringkas versi Inti
tasks/                 Rencana & checklist implementasi
```

---

## QA & Pengujian

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm test               # jest
npx expo-doctor        # pemeriksaan dependensi & konfigurasi
npx expo export --platform web
```

Status terakhir: typecheck bersih, lint bersih, **28 test lulus** (6 suite). Cakupan test: ketersediaan & aturan booking, status pembayaran, harga sewa, kuota paket Free/Pro, laporan & ekspor teks, serta seed data. Skema, RLS, dan RPC Supabase diuji manual lewat SQL Editor + aplikasi setelah kredensial `.env` diisi.

> Sesi login disimpan di penyimpanan lokal perangkat (AsyncStorage; browser memakai `localStorage`); seluruh data bisnis diambil dari Supabase dan disegarkan setelah setiap perubahan atau lewat tarik-ke-bawah.

### Build dengan EAS (opsional)

```bash
npx eas-cli@latest build --profile preview
```

Folder `ios/` dan `android/` tidak di-commit (Continuous Native Generation); konfigurasi native ada di `app.json`.

---

## Batasan Versi Demo

- Membutuhkan koneksi internet dan project Supabase yang aktif.
- Langganan Pro dan pembayaran adalah simulasi (tidak ada penagihan nyata).
- Foto mobil yang dipilih dari galeri/kamera disimpan sebagai URI lokal perangkat (belum diunggah ke Supabase Storage), sehingga hanya tampil di perangkat yang sama; foto contoh bawaan tetap tampil di semua perangkat.
- Invoice dan ekspor laporan berupa teks (salin/WhatsApp), bukan PDF.
- Sengaja tidak disertakan: denda telat/km otomatis, deposit, pengingat pajak/STNK/asuransi, GPS/peta, trial, kode undangan, dan onboarding panjang.
