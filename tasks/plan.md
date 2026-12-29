# Implementation Plan: RentalKu Inti

Source spec: `spec/SPEC-rentalku.md`

## Overview
Menyederhanakan RentalKu menjadi produk inti yang ramping: **mencatat siapa menyewa mobil apa, kapan, dan sudah dibayar berapa**, dengan pembagian paket **Free vs Pro** untuk memenuhi tugas. Data bisnis disimpan di Supabase (PostgreSQL + Auth) dengan RLS per bisnis dan RPC untuk aturan bisnis. Fokus pada alur booking, mobil, pelanggan, pembayaran yang jelas, dan laporan ringkas tanpa fitur berlebihan.

## Architecture Decisions
- Backend Supabase: PostgreSQL + Auth; klien memakai `@supabase/supabase-js` dengan sesi dipersist di AsyncStorage.
- Baca data lewat RLS select per `business_id`; semua penulisan lewat RPC `SECURITY DEFINER` (validasi, kuota paket, ketersediaan jadwal, pembayaran, pembatalan + pengembalian dana).
- Logika bisnis murni di `src/domain` (mudah diuji dan dicerminkan di SQL).
- Store React Context async (`AppProvider`): sesi, pemuatan workspace, aksi RPC + muat ulang, pull-to-refresh, state error/retry.
- Navigasi Expo Router: root Stack + `Stack.Protected` (auth/app), tab utama Beranda, Booking, Mobil, Pelanggan, Lainnya.
- Pembayaran: satu kartu ringkas (Total tagihan, Sudah dibayar, Sisa tagihan), tombol utama “Catat Pembayaran”, label ramah (Dibayar sebagian, Lunas, Dana dikembalikan), riwayat selalu tampil.
- Tanpa peta, GPS, mock API, undangan, onboarding, trial, atau deposit.
- Overlay (bottom sheet, confirm) komponen sendiri.

## Task List

### Fase 0 — Fondasi
- [x] Task 1: Setup proyek, dependensi, aset, app.json, Jest
- [x] Task 2: Token desain + komponen dasar
- [x] Task 3: Overlay & input khusus
- [x] Task 4: Tipe & aturan domain inti + unit test
- [x] Task 5: Migrasi backend ke Supabase (schema, RLS, RPC, seed/demo installer, mapper) dan store async

### Fase 1 — Auth ramping & shell
- [x] Task 6: Masuk email/nomor HP + kata sandi via Supabase Auth, masuk cepat demo (owner/karyawan)
- [x] Task 7: Hapus onboarding, daftar, gabung, lupa password, setup bisnis
- [x] Task 8: Root layout, guard auth/role, tab bar 5 tab, state error/retry + pull-to-refresh
- [x] Task 9: Beranda ringkas (booking hari ini, aktif, mobil disewa, uang masuk owner)

### Fase 2 — Mobil, paket, pelanggan
- [x] Task 10: Paket Free vs Pro tanpa trial, PaywallSheet, halaman Langganan
- [x] Task 11: Daftar & Detail Mobil (foto opsional, arsip/pulihkan, servis)
- [x] Task 12: Form Tambah/Edit Mobil + gate kuota Free
- [x] Task 13: Pelanggan (daftar, cari, filter, detail, tambah/edit, blacklist)

### Fase 3 — Booking & operasional ringan
- [x] Task 14: Daftar & Detail Booking (chip status, kartu ringkas)
- [x] Task 15: Buat Booking tanpa langkah pembayaran, diarahkan ke detail dengan petunjuk pembayaran
- [x] Task 16: Check-out & Check-in ringan (odometer, BBM, catatan, biaya tambahan check-in)
- [x] Task 17: Perbaikan UX pembayaran (kartu tagihan, tombol utama Catat Pembayaran, riwayat selalu tampil) + Invoice (salin & WhatsApp)
- [x] Task 18: Pembatalan booking Akan Datang + pengembalian dana otomatis

### Fase 4 — Lainnya, tim, laporan, pengaturan
- [x] Task 19: Lainnya, Profil, Bantuan, Keluar
- [x] Task 20: Tim (tambah karyawan langsung, aktif/nonaktif, kuota Pro)
- [x] Task 21: Laporan bulanan (ringkasan Free, rincian + ekspor teks Pro)
- [x] Task 22: Pengaturan Bisnis + reset data demo

### Fase 5 — Pembersihan & QA
- [x] Task 23: Hapus modul lama (peta, tracking, undangan, onboarding, mock API)
- [x] Task 24: Typecheck, lint, unit test, expo-doctor, ekspor web, dokumentasi
- [x] Task 25: Uji manual dengan proyek Supabase nyata (akun demo, CRUD, booking, pembayaran, batal/refund, paket Free/Pro, reset demo)

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Fitur melebar lagi | Sedang | Fokus pada inti; fitur baru di luar alur utama ditunda |
| Proyek Supabase gratis pause / butuh internet | Sedang | Pesan error + tombol Coba Lagi; dokumentasi di README |
| Skema SQL belum teruji di instance nyata | Tinggi | Jalankan `schema.sql` lalu `seed.sql` di SQL Editor; panduan QA manual di README |
| Seed tanggal basi | Rendah | Seed SQL relatif terhadap `demo_at()` (Asia/Jakarta) |
| Build rilis butuh akun EAS | Rendah | Cukup Expo Go/web untuk demo; catat di README |
