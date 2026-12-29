# RentalKu — Aplikasi Pencatatan Rental Mobil

RentalKu adalah aplikasi mobile (Expo SDK 58, React Native, Expo Router, TypeScript) untuk mencatat hal-hal utama sebuah rental mobil: **siapa menyewa mobil apa, kapan, dan sudah dibayar berapa**. Aplikasi ini juga menyediakan **versi Free dan berbayar (Pro)** sebagai bagian dari tugas.

Versi ini adalah **demo lokal-first** (data tersimpan di perangkat lewat AsyncStorage). Tidak ada backend, GPS, atau penagihan nyata.

Repo: <https://github.com/Zutma/rental-mobil-react>

---

## Akun Demo

Data contoh **Rental Budi** (paket Pro, 5 mobil, 3 pengguna, 8 pelanggan, 9 booking, 11 pembayaran) dimuat otomatis saat pertama kali dibuka.

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Pemilik (akses penuh) | `budi@rentalbudi.id` | `rentalku123` |
| Karyawan (operasional) | `dedi@rentalbudi.id` | `rentalku123` |

- Halaman **Masuk** menyediakan tombol masuk cepat untuk kedua akun demo.
- Kata sandi tersimpan lokal tanpa enkripsi. Jangan gunakan kata sandi asli.
- Di **Lainnya → Pengaturan Bisnis**, pemilik dapat menekan **Kembalikan Data Demo** untuk mereset seluruh data ke kondisi awal Rental Budi (paket Pro).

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
- **Detail Booking**: informasi pelanggan, mobil, jadwal, tagihan, sisa, riwayat pembayaran (bisa dilipat), dan satu tombol utama sesuai status (Check-out / Check-in / Lihat Invoice). Pembayaran dicatat terpisah lewat **Catat Pembayaran**. Opsi lain (invoice, batal untuk status Akan Datang) dilipat di bagian bawah.
- **Check-out / Check-in ringan**: odometer (opsional), BBM (stepper 0–100%), catatan, dan biaya tambahan manual khusus check-in. Tanpa foto wajib, checklist, tanda tangan, atau denda otomatis.
- **Pembayaran**: nominal, metode (transfer/tunai/qris), tanggal, catatan. Jenis DP/pelunasan ditentukan otomatis dari sisa tagihan; kelebihan bayar ditolak.
- **Invoice**: satu halaman berisi kop bisnis, pelanggan, mobil, rincian tagihan, status, dan riwayat pembayaran; tombol **Salin** dan **Kirim WhatsApp**.
- **Pembatalan**: hanya untuk booking Akan Datang; dana yang sudah masuk otomatis dicatat sebagai refund.
- **Mobil**: tambah/edit (foto opsional, merek, model, pelat, tarif/hari), ubah status servis/tersedia, arsip/pulihkan (diblokir bila ada booking aktif).
- **Tim**: pemilik menambah karyawan langsung (nama, email, kata sandi minimal 6 karakter), serta mengaktifkan/menonaktifkan karyawan.
- **Laporan bulanan**: navigasi bulan, KPI (pendapatan, booking selesai, piutang, utilisasi armada); Pro membuka mobil terlaris, transaksi terbaru, dan **Salin Laporan**.
- **Profil**: ubah nama/email/telepon dan ganti kata sandi.
- **Pengaturan Bisnis**: identitas bisnis (nama, kota, alamat, kode pos, WhatsApp, email) dan reset data demo.

---

## Menjalankan Aplikasi

Prasyarat: Node.js 20+ dan npm.

```bash
npm install
npx expo start
```

- **Expo Go**: pindai QR dari terminal.
- **Android/iOS**: `npx expo start --android` / `npx expo start --ios`.
- **Web**: `npx expo start --web`.
- Izin galeri/kamera hanya dipakai untuk foto mobil (opsional).

---

## Aturan Bisnis

- **Status mobil**: `Tersedia`, `Disewa`, `Servis`, `Arsip`. Mobil Servis/Arsip tidak dapat dibooking; mobil Arsip tidak dihitung kuota.
- **Status booking**: `Akan Datang` → `Sedang Berjalan` → `Selesai`; atau `Batal` (hanya dari Akan Datang). Booking baru selalu berstatus Akan Datang.
- **Status pembayaran** (turunan): `Belum Bayar`, `DP`, `Lunas`, `Refund`.
- **Harga**: `jumlah hari × tarif per hari`, dibulatkan dari selisih tanggal (minimal 1 hari).
- **Biaya tambahan**: hanya diisi manual saat check-in, ditambahkan ke tagihan.
- **Pendapatan**: DP + pelunasan − refund dalam periode. Piutang = sisa tagihan booking non-batal.
- **Pembatalan**: refund sebesar dana bersih yang sudah diterima.
- **Ketersediaan mobil**: mobil Servis/Arsip atau yang overlap dengan booking Akan Datang/Sedang Berjalan tidak dapat dipilih.

---

## Struktur Proyek

```
src/
  app/                 Rute Expo Router (auth, tabs, booking, checkout/checkin, invoice, dll.)
  components/          Komponen bersama (BookingCard, CarPhoto, PaywallSheet, OwnerGate)
  components/ui/       Kit UI (Button, Card, Input, BottomSheet, Calendar, Toast, dll.)
  constants/           Token warna, font, radius, aset gambar
  data/                Seed “Rental Budi” & persistensi AsyncStorage
  domain/              Tipe & logika bisnis murni (+ unit test)
  features/            Form & komponen per modul (fleet, customers, bookings)
  store/               AppProvider (state, aksi) & tipe input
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

Status terakhir: typecheck bersih, lint bersih, **28 test lulus** (6 suite), `expo-doctor` 20/20 pemeriksaan lulus, dan ekspor web berhasil.

Cakupan test: ketersediaan & aturan booking, status pembayaran, harga sewa, kuota paket Free/Pro, laporan & ekspor teks, serta seed data.

### Build dengan EAS (opsional)

```bash
npx eas-cli@latest build --profile preview
```

Folder `ios/` dan `android/` tidak di-commit (Continuous Native Generation); konfigurasi native ada di `app.json`.

---

## Batasan Versi Demo

- Data hanya tersimpan lokal di perangkat/browser; tidak ada sinkronisasi server.
- Langganan Pro dan pembayaran adalah simulasi (tidak ada penagihan nyata).
- Invoice dan ekspor laporan berupa teks (salin/WhatsApp), bukan PDF.
- Sengaja tidak disertakan: denda telat/km otomatis, deposit, pengingat pajak/STNK/asuransi, GPS/peta, trial, kode undangan, dan onboarding panjang.
