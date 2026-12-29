# Spec: RentalKu — V1

## Objective
Aplikasi mobile SaaS multi-tenant untuk bisnis rental mobil (belajar/tugas, local-first). Pemilik mendapat akses penuh; Karyawan hanya operasional. Semua angka dihitung dari data lokal, bukan hardcode.

## Tech Stack
Expo SDK 58, React Native 0.88, React 19.3, Expo Router, TypeScript strict, React Compiler. Tambahan: `react-native-maps`, `@react-native-async-storage/async-storage`, `expo-location`, `expo-image-picker`, `expo-clipboard`, `@expo/vector-icons`, `@expo-google-fonts/plus-jakarta-sans`, `jest-expo`.

## Commands
- Dev: `npx expo start` / `npx expo start --web`
- Typecheck: `npx tsc --noEmit`
- Lint: `npx expo lint`
- Test: `npm test -- --watchAll=false`
- Diagnosa: `npx expo-doctor`

## Project Structure
- `src/app/` — rute Expo Router: `(auth)`, `(setup)`, `(tabs)`, `mobil`, `booking`, `pelanggan`, `tim`, `peta`, `laporan`, `langganan`, `pengaturan`, `profil`, `bantuan`.
- `src/components/ui/` — komponen generik; `src/components/domain/` — komponen fitur.
- `src/domain/` — tipe, format, harga, booking, paket, izin, laporan (+ test di `__tests__`).
- `src/store/` — AppProvider, reducer, selectors, actions.
- `src/data/` — seed + adapter AsyncStorage.
- `assets/images/rentalku/` — aset hasil ekstrak Figma.
- `server/` — mock tracking API opsional (bonus).

## Code Style
TypeScript strict, functional component + hooks, `StyleSheet`, token dari `src/constants/theme.ts`, import `@/`, logika bisnis murni di `src/domain`.
```ts
export const formatRupiah = (n: number) =>
  `Rp${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
```

## Testing Strategy
Unit test Jest untuk aturan murni: harga sewa, status booking/pembayaran, check-in (telat, km lebih, deposit), kuota paket, pendapatan tanpa deposit, overlap jadwal, izin role. UI diverifikasi manual di web + Expo Go.

## Boundaries
- Always: validasi input, pakai token, hitung dari store, cek `businessId` & role, copy “Anda”, format `Rp1.375.000`, `12 Des 2026`, `09.00 WIB`.
- Ask first: dependensi baru, perubahan aturan bisnis, hapus test.
- Never: folder `ios/`/`android/` manual, commit API key, deposit sebagai pendapatan, buka layar pemilik untuk karyawan.

## Business Rules
- Paket: Free = 5 mobil aktif, 1 pengguna, lokasi terakhir, laporan ringkasan. Pro Trial 14 hari / Pro = mobil tanpa batas, 5 pengguna total, live GPS dummy + geofence + riwayat 30 hari, laporan lengkap + export. Harga Pro Rp99.000/bulan (simulasi).
- Mobil: Tersedia, Disewa, Servis, Arsip. Booking: Menunggu Bayar, Akan Datang, Sedang Berjalan, Selesai, Batal. Pembayaran: Belum Bayar, DP, Lunas, Refund (turunan).
- Buat booking: Bayar nanti → Menunggu Bayar; DP/Lunas → Akan Datang. Check-out → Sedang Berjalan + mobil Disewa. Check-in → Selesai + mobil Tersedia. Batal dengan pembayaran → Refund.
- Biaya check-in: telat `min(harga/hari, ceil(jam telat) × 10% × harga/hari)`, km lebih di atas 300 km/hari × Rp1.500, BBM & kerusakan manual. Deposit menutup biaya lalu sisanya kembali.
- Pendapatan = DP + Pelunasan + biaya tambahan terbayar/terpakai − Refund; deposit awal bukan pendapatan.
- Seed: “Rental Budi” Pro Trial, 5 mobil, 2 karyawan, 1 undangan kode `849201`, pelanggan & booking relatif terhadap hari ini. Akun demo: `budi@rentalbudi.id` (Pemilik), `dedi@rentalbudi.id` (Karyawan), password `rentalku123`.

## Success Criteria
- Alur baru: onboarding → daftar → setup → beranda kosong; login cepat owner/karyawan berfungsi.
- Owner bisa CRUD mobil/pelanggan, membuat booking, check-out/in, mencatat pembayaran, melihat invoice, mengelola tim/laporan/pengaturan/peta.
- Paywall muncul saat mobil ke-6 di Free; trial/pro membuka kunci.
- Karyawan tidak melihat menu/omzet pemilik dan tidak bisa mengubah armada.
- Peta asli berfungsi di native (Expo Go), fallback web tersedia; data dummy dari seed/API.
- `tsc`, `lint`, unit test, dan `expo-doctor` bersih.

## Out of Scope (Deferred)
Backend nyata, payment gateway/billing, GPS hardware/live device, push notification, OCR, PDF, dark mode, bahasa Inggris, marketplace pelanggan, build rilis dengan Google Maps API key.

## Open Questions
Tidak ada — pengguna menyetujui ringkasan rencana dan meminta implementasi.
