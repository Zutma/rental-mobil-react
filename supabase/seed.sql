-- RentalKu - data contoh Rental Budi (paket Pro) + 3 akun demo.
-- Jalankan file ini setelah supabase/schema.sql di SQL Editor Supabase.
-- Kata sandi semua akun demo: rentalku123
--   Pemilik : budi@rentalbudi.id (081234567890)
--   Karyawan: dedi@rentalbudi.id (081298765432)
--   Karyawan: rina@rentalbudi.id (081377788899)

select public.install_demo_business('pro');

notify pgrst, 'reload schema';
