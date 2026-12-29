# Capability Map: RentalKu Inti

| Module id | Responsibility | Depends on |
|---|---|---|
| design-system | Token desain, komponen dasar, overlay, form controls | — |
| data-core | Tipe domain, aturan bisnis, seed, store lokal, persistensi | — |
| auth | Masuk cepat demo owner/karyawan, logout | design-system, data-core |
| app-shell | Root layout, guard auth/role, tab bar 5 tab | auth, data-core |
| dashboard | Beranda ringkas dari data nyata | app-shell, data-core |
| fleet | Daftar, detail, tambah/edit/arsip mobil, kuota | app-shell, data-core |
| monetization | Langganan Free/Pro, paywall | business, data-core |
| customers | Daftar, detail, tambah/edit pelanggan, blacklist, pilih cepat | app-shell, data-core |
| bookings | Daftar, buat booking, detail, check-out/in ringan, pembatalan, pembayaran, invoice | fleet, customers, data-core |
| team | Tambah karyawan langsung, aktif/nonaktif, kuota Pro | app-shell, monetization |
| reports | Laporan bulanan ringkas (Free) dan rincian/ekspor teks (Pro) | monetization, data-core |
| settings | Profil, kata sandi, pengaturan bisnis, reset data demo, bantuan | app-shell, data-core |
| quality | Polish state, aksesibilitas, QA, dokumentasi | semua |

Build order: design-system + data-core → auth → app-shell → dashboard → monetization + fleet + customers → bookings → team + reports + settings → quality.
