# Task Checklist — RentalKu Inti

## Fase 0 — Fondasi
- [x] T1 Setup proyek, dependensi, aset, app.json, Jest
- [x] T2 Token desain + komponen dasar
- [x] T3 Overlay & input khusus
- [x] T4 Tipe & aturan domain inti + unit test
- [x] T5 Backend Supabase (tabel, RLS, RPC, seed, mapper) + store async
- [x] Checkpoint A: app boot, komponen tampil, test domain & seed lulus

## Fase 1 — Auth ramping & shell
- [x] T6 Masuk email/nomor HP + kata sandi via Supabase Auth, masuk cepat demo
- [x] T7 Hapus onboarding, daftar, gabung, lupa password, setup bisnis
- [x] T8 Root layout, guard auth/role, tab bar 5 tab, error/retry, pull-to-refresh
- [x] T9 Beranda ringkas
- [x] Checkpoint B: masuk owner/karyawan langsung ke beranda dengan data dari Supabase

## Fase 2 — Mobil, paket, pelanggan
- [x] T10 Langganan Free vs Pro, PaywallSheet
- [x] T11 Daftar & Detail Mobil
- [x] T12 Form Tambah/Edit/Arsip Mobil + gate paywall
- [x] T13 Pelanggan (daftar, cari, filter, detail, form, blacklist)
- [x] Checkpoint C: paywall mobil ke-6, CRUD pelanggan, karyawan hanya lihat armada

## Fase 3 — Booking & operasional ringan
- [x] T14 Daftar & Detail Booking
- [x] T15 Buat Booking tanpa pembayaran
- [x] T16 Check-out, Check-in ringan, Pembatalan + pengembalian dana
- [x] T17 Perbaikan UX Pembayaran (kartu tagihan, tombol Catat Pembayaran, riwayat selalu tampil) + Invoice
- [x] Checkpoint D: siklus booking lengkap

## Fase 4 — Lainnya, tim, laporan, pengaturan
- [x] T18 Lainnya, Profil, Bantuan, Keluar
- [x] T19 Tim + tambah karyawan langsung + aktif/nonaktif
- [x] T20 Laporan bulanan (ringkasan Free, rincian/ekspor Pro)
- [x] T21 Pengaturan Bisnis + reset data demo, ubah kata sandi
- [x] Checkpoint E: semua menu berfungsi, role & paket teruji

## Fase 5 — Pembersihan & QA
- [x] T22 Hapus peta, tracking, mock API, dan rute lama
- [x] T23 Typecheck, lint, unit test, expo-doctor, ekspor web
- [x] T24 Perbarui README, spec, dan tasks
- [ ] T25 Uji manual dengan proyek Supabase nyata (butuh URL + anon key di `.env`)
- [ ] Checkpoint F: siap direview
