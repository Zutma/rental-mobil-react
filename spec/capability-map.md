# Capability Map: RentalKu V1

| Module id | Responsibility | Depends on |
|---|---|---|
| design-system | Token desain, komponen dasar, overlay, form controls | — |
| data-core | Tipe domain, aturan bisnis, seed, store lokal, persistensi | — |
| onboarding-auth | Onboarding, masuk, daftar, lupa password, gabung kode undangan | design-system, data-core |
| business-setup | Setup profil bisnis 2 langkah + pilih paket | onboarding-auth |
| app-shell | Root layout, guard auth/role, tab bar 5 tab | onboarding-auth, business-setup, data-core |
| dashboard | Beranda pemilik & karyawan dari data nyata | app-shell, data-core |
| fleet | Daftar, detail, tambah/edit/arsip mobil, kuota | app-shell, data-core |
| monetization | Langganan, paywall, mode demo paket | business-setup, data-core |
| customers | Daftar, detail, tambah/edit pelanggan, picker | app-shell, data-core |
| bookings | Daftar, buat booking, detail, check-out/in, pembayaran, invoice | fleet, customers, data-core |
| more-hub | Lainnya, profil, bantuan, pengaturan | app-shell, monetization |
| team-reports | Tim & undangan, laporan | more-hub, monetization |
| fleet-map | Peta asli + fallback web, detail pelacakan, mock API bonus | fleet, monetization, app-shell |
| quality | Polish state, aksesibilitas, QA, dokumentasi | semua |

Build order: design-system + data-core → onboarding-auth → business-setup → app-shell → dashboard → monetization + fleet + customers → bookings → more-hub → team-reports → fleet-map → quality.
