# Spec: RentalKu — Inti

## Objective
Aplikasi mobile untuk mencatat inti bisnis rental mobil: **siapa menyewa mobil apa, kapan, dan sudah dibayar berapa**. Wajib menunjukkan versi **Free** dan **berbayar (Pro)** sebagai bagian tugas. Backend memakai Supabase (PostgreSQL + Auth) dengan RLS per bisnis dan RPC untuk aturan bisnis.

## Tech Stack
Expo SDK 58, React Native 0.88, React 19.3, Expo Router, TypeScript strict, React Compiler. Dependensi utama: `@supabase/supabase-js`, `react-native-url-polyfill`, `@react-native-async-storage/async-storage` (sesi login), `expo-image-picker`, `expo-clipboard`, `@expo/vector-icons`, `@expo-google-fonts/plus-jakarta-sans`, `jest-expo`.

## Commands
- Dev: `npx expo start` / `npx expo start --web`
- Typecheck: `npx tsc --noEmit`
- Lint: `npx expo lint`
- Test: `npm test -- --runInBand`
- Diagnosa: `npx expo-doctor`

## Project Structure
- `src/app/` — rute Expo Router: `(auth)/masuk`, `(tabs)` (beranda, booking, mobil, pelanggan, lainnya), `booking-baru`, `booking-detail/[id]`, `checkout/[id]`, `checkin/[id]`, `invoice/[id]`, `kendaraan`, `pelanggan`, `tim`, `laporan`, `langganan`, `pengaturan`, `profil`, `bantuan`.
- `src/components/ui/` — komponen generik; `src/components/` — komponen bersama.
- `src/domain/` — tipe, format, harga, booking, ketersediaan, paket, laporan (+ test di `__tests__`).
- `src/store/` — AppProvider async: sesi Supabase, pemuatan workspace via RLS, aksi RPC, pull-to-refresh, state error/retry.
- `src/services/` — klien Supabase (`supabase.ts`), mapper baris ↔ domain (`mappers.ts`).
- `src/data/` — seed lokal “Rental Budi” untuk unit test.
- `supabase/schema.sql` — tabel, index unik, RLS, helper, RPC bisnis (`SECURITY DEFINER`), fungsi data demo.
- `supabase/seed.sql` — memanggil `install_demo_business('pro')` untuk akun & data contoh.
- `.env.example` — contoh `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## Code Style
TypeScript strict, functional component + hooks, `StyleSheet`, token dari `src/constants/theme.ts`, import `@/`, logika bisnis murni di `src/domain`. Bahasa UI Indonesia dengan sapaan “Anda”; format `Rp1.375.000`, `12 Des 2026`, `09.00 WIB`.

## Testing Strategy
Unit test Jest untuk aturan murni: harga sewa, status booking/pembayaran, ketersediaan jadwal, kuota paket, laporan & ekspor teks, seed data. UI diverifikasi lewat typecheck, lint, ekspor web, dan uji manual.

## Boundaries
- Always: validasi input, pakai token, hitung dari store, cek `businessId` & role.
- Ask first: dependensi baru, perubahan aturan bisnis, hapus test.
- Never: folder `ios/`/`android/` manual, commit API key, buka layar pemilik untuk karyawan.

## Business Rules
- **Paket**: Free = maks. 5 mobil aktif, 1 pengguna (pemilik), laporan ringkasan. Pro Rp99.000/bulan (simulasi) = mobil tanpa batas, maks. 5 pengguna, laporan rincian + ekspor teks. Tanpa trial.
- **Mobil**: Tersedia, Disewa, Servis, Arsip. Booking: Akan Datang, Sedang Berjalan, Selesai, Batal. Pembayaran (turunan): Belum dibayar, Dibayar sebagian, Lunas, Dana dikembalikan. Jenis transaksi `dp`/`pelunasan`/`refund` ditampilkan sebagai Pembayaran awal / Pelunasan / Dana dikembalikan.
- **Booking**: dibuat dengan status Akan Datang tanpa langkah pembayaran; setelah simpan diarahkan ke detail dengan petunjuk mencatat pembayaran. Check-out → Sedang Berjalan + mobil Disewa. Check-in → Selesai + mobil Tersedia, boleh menambah biaya tambahan manual. Batal hanya dari Akan Datang dan mencatat pengembalian dana sebesar dana bersih yang sudah diterima.
- **Harga**: jumlah hari × tarif/hari (minimal 1 hari). Total tagihan = harga sewa + biaya tambahan check-in.
- **Pendapatan**: Pembayaran awal + pelunasan − pengembalian dana. Piutang = sisa tagihan booking non-batal.
- **Paywall**: mobil ke-6 di Free, tambah karyawan saat Free atau penuh, rincian/ekspor laporan di Free. Turun ke Free ditolak bila >5 mobil aktif; jika berhasil karyawan dinonaktifkan.
- **Seed**: “Rental Budi” paket Pro, 3 pengguna, 5 mobil, 8 pelanggan, 9 booking, 11 pembayaran. Akun demo: `budi@rentalbudi.id` (Pemilik), `dedi@rentalbudi.id` & `rina@rentalbudi.id` (Karyawan), kata sandi `rentalku123`; bisa login memakai email atau nomor HP.
- **Keamanan**: RLS membatasi baca per `business_id`; penulisan hanya lewat RPC `SECURITY DEFINER` yang memeriksa sesi aktif, peran pemilik/karyawan, kuota paket, dan validasi input. `service_role` tidak pernah dipakai di klien.

## Success Criteria
- Masuk cepat owner/karyawan (email atau nomor HP) langsung ke beranda; data bisnis dimuat dari Supabase.
- Owner bisa CRUD mobil/pelanggan, membuat booking, check-out/in, mencatat pembayaran, melihat & mengirim invoice, mengelola tim/laporan/pengaturan.
- Paywall muncul sesuai batas Free; Pro membuka kuota dan laporan lengkap.
- Karyawan tidak melihat menu/omzet pemilik dan tidak bisa mengubah armada.
- RLS/RPC menolak akses lintas bisnis, akun nonaktif, dan pelanggaran kuota dengan pesan Indonesia.
- `tsc`, `lint`, unit test, `expo-doctor`, dan ekspor web bersih.

## Out of Scope (Deferred)
Denda telat/km otomatis, deposit, pengingat pajak/STNK/asuransi, tanda tangan/checklist/foto wajib, GPS/peta, trial, kode undangan, onboarding panjang, unggah foto ke Supabase Storage, payment gateway nyata, PDF, push notification, dark mode.
