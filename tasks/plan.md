# Implementation Plan: RentalKu Inti

Source spec: `spec/SPEC-rentalku.md`

## Overview
Menyederhanakan RentalKu menjadi produk inti yang ramping: **mencatat siapa menyewa mobil apa, kapan, dan sudah dibayar berapa**, dengan pembagian paket **Free vs Pro** untuk memenuhi tugas. Fokus pada alur booking, mobil, pelanggan, pembayaran, dan laporan ringkas tanpa fitur berlebihan.

## Architecture Decisions
- Local-first: React Context, persistensi AsyncStorage (key `@rentalku/state/v2`), seed relatif tanggal, data ter-scope `businessId`.
- Logika bisnis murni di `src/domain` (mudah diuji).
- Navigasi Expo Router: root Stack + `Stack.Protected` (auth/app), tab utama Beranda, Booking, Mobil, Pelanggan, Lainnya.
- Tanpa peta, GPS, mock API, undangan, onboarding, trial, atau deposit.
- Overlay (bottom sheet, confirm) komponen sendiri.

## Task List

### Fase 0 — Fondasi
- [x] Task 1: Setup proyek, dependensi, aset, app.json, Jest
- [x] Task 2: Token desain + komponen dasar
- [x] Task 3: Overlay & input khusus
- [x] Task 4: Tipe & aturan domain inti + unit test
- [x] Task 5: Store lokal, seed, persistensi

### Fase 1 — Auth ramping & shell
- [x] Task 6: Masuk dengan masuk cepat demo (owner/karyawan)
- [x] Task 7: Hapus onboarding, daftar, gabung, lupa password, setup bisnis
- [x] Task 8: Root layout, guard auth/role, tab bar 5 tab
- [x] Task 9: Beranda ringkas (booking hari ini, aktif, mobil disewa, uang masuk owner)

### Fase 2 — Mobil, paket, pelanggan
- [x] Task 10: Paket Free vs Pro tanpa trial, PaywallSheet, halaman Langganan
- [x] Task 11: Daftar & Detail Mobil (foto opsional, arsip/pulihkan, servis)
- [x] Task 12: Form Tambah/Edit Mobil + gate kuota Free
- [x] Task 13: Pelanggan (daftar, cari, filter, detail, tambah/edit, blacklist)

### Fase 3 — Booking & operasional ringan
- [x] Task 14: Daftar & Detail Booking (chip status, kartu ringkas)
- [x] Task 15: Buat Booking tanpa langkah pembayaran
- [x] Task 16: Check-out & Check-in ringan (odometer, BBM, catatan, biaya tambahan check-in)
- [x] Task 17: Catat Pembayaran + Invoice (salin & WhatsApp)
- [x] Task 18: Pembatalan booking Akan Datang + refund otomatis

### Fase 4 — Lainnya, tim, laporan, pengaturan
- [x] Task 19: Lainnya, Profil, Bantuan, Keluar
- [x] Task 20: Tim (tambah karyawan langsung, aktif/nonaktif, kuota Pro)
- [x] Task 21: Laporan bulanan (ringkasan Free, rincian + ekspor teks Pro)
- [x] Task 22: Pengaturan Bisnis + reset data demo

### Fase 5 — Pembersihan & QA
- [x] Task 23: Hapus modul lama (peta, tracking, undangan, onboarding, mock API)
- [x] Task 24: Typecheck, lint, unit test, expo-doctor, ekspor web, dokumentasi

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Fitur melebar lagi | Sedang | Fokus pada inti; fitur baru di luar alur utama ditunda |
| Data lokal hilang saat ganti perangkat | Sedang | Reset data demo tersedia di Pengaturan |
| Seed tanggal basi | Rendah | Seed relatif terhadap hari ini |
| Build rilis butuh akun EAS | Rendah | Cukup Expo Go/web untuk demo; catat di README |
