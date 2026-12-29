# Capability Map: RentalKu Inti

| Module id | Responsibility | Depends on |
|---|---|---|
| design-system | Token desain, komponen dasar, overlay, form controls, pull-to-refresh | — |
| data-core | Tipe domain, aturan bisnis, format, seed fixture untuk unit test | — |
| backend | Skema Supabase (PostgreSQL), RLS per bisnis, RPC aturan bisnis, seed/demo installer, mapper baris ↔ domain | data-core |
| store | AppProvider async: sesi Supabase, pemuatan workspace, aksi RPC, refresh, error/retry | backend, data-core |
| auth | Masuk email/nomor HP + kata sandi via Supabase Auth, masuk cepat demo owner/karyawan, logout, ubah kata sandi | design-system, store |
| app-shell | Root layout, guard auth/role, tab bar 5 tab | auth, store |
| dashboard | Beranda ringkas dari data nyata | app-shell, store |
| fleet | Daftar, detail, tambah/edit/arsip mobil, kuota | app-shell, store |
| monetization | Langganan Free/Pro, paywall, simulasi upgrade/downgrade | backend, store |
| customers | Daftar, detail, tambah/edit pelanggan, blacklist, pilih cepat | app-shell, store |
| bookings | Daftar, buat booking, detail, check-out/in ringan, pembatalan + pengembalian dana, pembayaran, invoice | fleet, customers, backend, store |
| team | Tambah karyawan langsung, aktif/nonaktif, kuota Pro | app-shell, backend, monetization |
| reports | Laporan bulanan ringkas (Free) dan rincian/ekspor teks (Pro) | monetization, data-core |
| settings | Profil, kata sandi, pengaturan bisnis, reset data demo, bantuan | app-shell, backend, store |
| quality | Polish state, aksesibilitas, QA, dokumentasi | semua |

Build order: design-system + data-core + backend → store → auth → app-shell → dashboard → monetization + fleet + customers → bookings → team + reports + settings → quality.
