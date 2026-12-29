# Implementation Plan: RentalKu V1

Source spec: `spec/SPEC-rentalku.md`

## Overview
Membangun aplikasi RentalKu bertahap: fondasi desain & domain â†’ auth/setup/shell â†’ armada/monetisasi/pelanggan â†’ booking & operasional â†’ menu lainnya, tim, laporan, peta, pengaturan â†’ polish & QA. Setiap increment diverifikasi lalu di-commit.

## Architecture Decisions
- Local-first: React Context + reducer, persistensi AsyncStorage, seed relatif tanggal, semua data ter-scope `businessId`.
- Logika bisnis murni di `src/domain` (mudah diuji dan ditukar ke API).
- Navigasi Expo Router: root Stack + `Stack.Protected` (auth/setup/app/owner), tab bar kustom 5 tab.
- Peta: `react-native-maps` native + `FleetMap.web.tsx` fallback; data koordinat dari seed / mock API (bonus).
- Overlay (bottom sheet, confirm) komponen sendiri agar tanpa dependensi tambahan.

## Task List

### Fase 0 â€” Fondasi
- [ ] Task 1: Setup proyek, dependensi, aset, app.json, Jest
- [ ] Task 2: Token desain + komponen dasar
- [ ] Task 3: Overlay & input khusus
- [ ] Task 4: Tipe & aturan domain + unit test
- [ ] Task 5: Store lokal, seed, persistensi

### Fase 1 â€” Auth, setup, shell, beranda
- [ ] Task 6: Onboarding, Masuk, Daftar, Lupa Password, Gabung
- [ ] Task 7: Setup bisnis 2 langkah
- [ ] Task 8: Root layout, guards, tab bar
- [ ] Task 9: Beranda owner & karyawan

### Fase 2 â€” Armada, monetisasi, pelanggan
- [ ] Task 10: Langganan, PaywallSheet, Mode Demo
- [ ] Task 11: Daftar & Detail Mobil
- [ ] Task 12: Form Tambah/Edit/Arsip Mobil + paywall
- [ ] Task 13: Pelanggan (list, detail, form, picker)

### Fase 3 â€” Booking & operasional
- [ ] Task 14: Daftar & Detail Booking
- [ ] Task 15: Buat Booking
- [ ] Task 16: Check-out, Check-in, Pembatalan
- [ ] Task 17: Catat Pembayaran + Invoice

### Fase 4 â€” Lainnya, tim, laporan, peta, pengaturan
- [ ] Task 18: Lainnya, Profil, Bantuan, Keluar
- [ ] Task 19: Tim & Karyawan + undangan
- [ ] Task 20: Laporan
- [ ] Task 21: Peta Armada + Detail Pelacakan + mock API
- [ ] Task 22: Pengaturan Akun & Bisnis

### Fase 5 â€” Polish & QA
- [ ] Task 23: Polish state, validasi, aksesibilitas, copy
- [ ] Task 24: QA akhir + dokumentasi demo

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Peta asli tidak jalan di web | Tinggi | Fallback web khusus; uji native di Expo Go |
| Cakupan besar | Tinggi | Increment + commit per fase, komponen reusable |
| URI foto lokal hilang | Sedang | Fallback placeholder + reset data demo |
| Seed tanggal basi | Sedang | Seed relatif terhadap hari ini |
| Build rilis butuh API key | Rendah | Cukup Expo Go untuk demo; catat di README |

