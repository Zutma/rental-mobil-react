-- RentalKu - skema Supabase (PostgreSQL)
-- Jalankan seluruh file ini di Supabase Dashboard -> SQL Editor.
-- Setelah itu jalankan supabase/seed.sql untuk mengisi data contoh Rental Budi.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- =====================================================================
-- Helper functions
-- =====================================================================

create or replace function public.normalize_phone(p_value text)
returns text
language sql
immutable
as $$
  select case
    when digits = '' then ''
    when left(digits, 2) = '62' then '0' || substr(digits, 3)
    else digits
  end
  from (
    select regexp_replace(coalesce(p_value, ''), '[^0-9]', '', 'g') as digits
  ) s;
$$;

create or replace function public.format_rupiah(p_amount bigint)
returns text
language sql
immutable
as $$
  select 'Rp' || replace(
    to_char(abs(coalesce(p_amount, 0)), 'FM999,999,999,999,999'),
    ',',
    '.'
  );
$$;

-- Waktu lokal Jakarta untuk data demo (09.00 WIB tetap 09.00 WIB di perangkat).
create or replace function public.demo_at(
  p_offset_days int,
  p_hour int default 9,
  p_minute int default 0
)
returns timestamptz
language sql
stable
as $$
  select (
    date_trunc('day', now() at time zone 'Asia/Jakarta')
    + make_interval(days => p_offset_days, hours => p_hour, mins => p_minute)
  ) at time zone 'Asia/Jakarta';
$$;

-- =====================================================================
-- Tables
-- =====================================================================

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default '',
  address text not null default '',
  postal_code text,
  whatsapp text not null,
  email text not null,
  logo_uri text,
  logo_initials text not null default 'RB',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  role text not null default 'employee' check (role in ('owner', 'employee')),
  status text not null default 'aktif' check (status in ('aktif', 'nonaktif')),
  created_at timestamptz not null default now()
);

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  brand text not null,
  model text not null,
  plate text not null,
  price_per_day bigint not null check (price_per_day > 0),
  status text not null default 'tersedia'
    check (status in ('tersedia', 'disewa', 'servis', 'arsip')),
  photo_uri text,
  photo_key text check (photo_key in ('xpander', 'avanza')),
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  phone text not null,
  address text,
  is_blacklisted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  code text not null,
  car_id uuid not null references public.cars (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_days int not null check (duration_days >= 1),
  price_per_day bigint not null,
  rental_subtotal bigint not null,
  total_bill bigint not null,
  status text not null default 'akan_datang'
    check (status in ('akan_datang', 'sedang_berjalan', 'selesai', 'batal')),
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid references public.users (id) on delete set null,
  checkout_at timestamptz,
  checkout_odometer int,
  checkout_fuel_percent int,
  checkout_notes text,
  checkin_at timestamptz,
  checkin_odometer int,
  checkin_fuel_percent int,
  checkin_notes text,
  checkin_extra_fee bigint not null default 0,
  cancelled_at timestamptz,
  cancel_reason text,
  unique (business_id, code)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  type text not null check (type in ('dp', 'pelunasan', 'refund')),
  amount bigint not null check (amount > 0),
  method text not null check (method in ('transfer', 'tunai', 'qris')),
  date timestamptz not null default now(),
  note text
);

create index if not exists bookings_business_idx on public.bookings (business_id);
create index if not exists bookings_car_idx on public.bookings (car_id);
create index if not exists payments_business_idx on public.payments (business_id);
create index if not exists payments_booking_idx on public.payments (booking_id);
create index if not exists cars_business_idx on public.cars (business_id);
create index if not exists customers_business_idx on public.customers (business_id);
create index if not exists users_business_idx on public.users (business_id);

create unique index if not exists users_email_unique
  on public.users (lower(email));
create unique index if not exists users_phone_unique
  on public.users (phone) where phone is not null and phone <> '';
create unique index if not exists cars_business_plate_unique
  on public.cars (business_id, upper(plate));
create unique index if not exists customers_business_phone_unique
  on public.customers (business_id, phone);

-- =====================================================================
-- Akses & RLS: baca sesuai bisnis, tulis hanya lewat RPC
-- =====================================================================

create or replace function public.current_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.business_id
  from public.users u
  where u.id = auth.uid()
    and u.status = 'aktif';
$$;

create or replace function public.require_active_profile()
returns public.users
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user public.users;
begin
  if auth.uid() is null then
    raise exception 'Sesi tidak ditemukan. Silakan masuk kembali.';
  end if;
  select * into v_user from public.users where id = auth.uid();
  if not found or v_user.business_id is null then
    raise exception 'Sesi tidak ditemukan. Silakan masuk kembali.';
  end if;
  if v_user.status <> 'aktif' then
    raise exception 'Akun Anda dinonaktifkan. Hubungi pemilik bisnis.';
  end if;
  return v_user;
end;
$$;

create or replace function public.require_owner()
returns public.users
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user public.users;
begin
  v_user := public.require_active_profile();
  if v_user.role <> 'owner' then
    raise exception 'Hanya pemilik bisnis yang dapat melakukan ini.';
  end if;
  return v_user;
end;
$$;

alter table public.businesses enable row level security;
alter table public.users enable row level security;
alter table public.cars enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;

drop policy if exists businesses_select_member on public.businesses;
create policy businesses_select_member on public.businesses
  for select to authenticated
  using (id = public.current_business_id());

drop policy if exists users_select_member on public.users;
create policy users_select_member on public.users
  for select to authenticated
  using (business_id = public.current_business_id() or id = auth.uid());

drop policy if exists cars_select_member on public.cars;
create policy cars_select_member on public.cars
  for select to authenticated
  using (business_id = public.current_business_id());

drop policy if exists customers_select_member on public.customers;
create policy customers_select_member on public.customers
  for select to authenticated
  using (business_id = public.current_business_id());

drop policy if exists bookings_select_member on public.bookings;
create policy bookings_select_member on public.bookings
  for select to authenticated
  using (business_id = public.current_business_id());

drop policy if exists payments_select_member on public.payments;
create policy payments_select_member on public.payments
  for select to authenticated
  using (business_id = public.current_business_id());

revoke all on table public.businesses, public.users, public.cars, public.customers,
  public.bookings, public.payments from anon;
revoke insert, update, delete, truncate, references, trigger
  on table public.businesses, public.users, public.cars, public.customers,
  public.bookings, public.payments from authenticated;
grant select on table public.businesses, public.users, public.cars, public.customers,
  public.bookings, public.payments to authenticated;

-- =====================================================================
-- RPC: autentikasi & profil
-- =====================================================================

create or replace function public.resolve_login_email(p_identifier text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_raw text := btrim(coalesce(p_identifier, ''));
  v_email text;
  v_phone text;
begin
  if v_raw = '' then
    return null;
  end if;

  if position('@' in v_raw) > 0 then
    select u.email into v_email
    from public.users u
    where lower(u.email) = lower(v_raw)
    limit 1;
    return v_email;
  end if;

  v_phone := public.normalize_phone(v_raw);
  if v_phone = '' then
    return null;
  end if;

  select u.email into v_email
  from public.users u
  where public.normalize_phone(coalesce(u.phone, '')) = v_phone
  limit 1;
  return v_email;
end;
$$;

create or replace function public.update_my_profile(
  p_name text,
  p_email text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.users;
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := public.normalize_phone(p_phone);
begin
  v_user := public.require_active_profile();

  if char_length(v_name) < 2 then
    raise exception 'Nama minimal 2 karakter.';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Format email tidak valid.';
  end if;
  if char_length(v_phone) < 9 then
    raise exception 'Nomor WhatsApp minimal 9 digit.';
  end if;

  if exists (
    select 1
    from public.users u
    where u.id <> v_user.id
      and (
        lower(u.email) = v_email
        or public.normalize_phone(coalesce(u.phone, '')) = v_phone
      )
  ) then
    raise exception 'Email atau nomor HP sudah dipakai akun lain.';
  end if;

  begin
    update public.users
      set name = v_name,
          email = v_email,
          phone = v_phone
      where id = v_user.id;
  exception when unique_violation then
    raise exception 'Email atau nomor HP sudah dipakai akun lain.';
  end;

  if lower(coalesce(v_user.email, '')) <> v_email then
    begin
      update auth.users
        set email = v_email,
            email_change = '',
            email_change_token_new = '',
            updated_at = now()
        where id = v_user.id;
    exception when unique_violation then
      raise exception 'Email sudah dipakai akun lain.';
    end;

    update auth.identities
      set identity_data = jsonb_set(
            coalesce(identity_data, '{}'::jsonb),
            '{email}',
            to_jsonb(v_email),
            true
          ),
          updated_at = now()
      where user_id = v_user.id
        and provider = 'email';
  end if;
end;
$$;

create or replace function public.update_business(
  p_name text,
  p_city text,
  p_address text,
  p_postal_code text,
  p_whatsapp text,
  p_email text,
  p_logo_uri text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_whatsapp text := public.normalize_phone(p_whatsapp);
  v_initials text;
begin
  v_owner := public.require_owner();

  if char_length(v_name) < 2 then
    raise exception 'Nama bisnis minimal 2 karakter.';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Format email bisnis tidak valid.';
  end if;
  if char_length(v_whatsapp) < 9 then
    raise exception 'Nomor WhatsApp bisnis minimal 9 digit.';
  end if;

  select upper(string_agg(left(part, 1), '' order by ord))
    into v_initials
  from (
    select part, ord
    from unnest(regexp_split_to_array(v_name, '[[:space:]]+')) with ordinality as t(part, ord)
    where part <> '' and ord <= 2
  ) s;
  if v_initials is null or v_initials = '' then
    v_initials := 'RB';
  end if;

  update public.businesses
    set name = v_name,
        city = btrim(coalesce(p_city, '')),
        address = btrim(coalesce(p_address, '')),
        postal_code = nullif(btrim(coalesce(p_postal_code, '')), ''),
        whatsapp = v_whatsapp,
        email = v_email,
        logo_uri = nullif(btrim(coalesce(p_logo_uri, '')), ''),
        logo_initials = v_initials
    where id = v_owner.business_id;
end;
$$;

create or replace function public.set_business_plan(p_plan text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_active_cars int;
begin
  v_owner := public.require_owner();

  if p_plan is null or p_plan not in ('free', 'pro') then
    raise exception 'Paket tidak dikenal.';
  end if;

  -- Kunci baris bisnis agar perubahan paket tidak balapan dengan kuota mobil/pengguna.
  perform 1 from public.businesses b where b.id = v_owner.business_id for update;

  if p_plan = 'free' then
    select count(*) into v_active_cars
    from public.cars
    where business_id = v_owner.business_id
      and status <> 'arsip';
    if v_active_cars > 5 then
      raise exception 'Paket Free hanya mendukung 5 mobil aktif. Arsipkan mobil berlebih terlebih dahulu.';
    end if;
  end if;

  update public.businesses
    set plan = p_plan
    where id = v_owner.business_id;

  if p_plan = 'free' then
    update public.users
      set status = 'nonaktif'
      where business_id = v_owner.business_id
        and role = 'employee';
  end if;
end;
$$;

-- =====================================================================
-- RPC: armada (mobil)
-- =====================================================================

create or replace function public.save_car(
  p_id uuid,
  p_brand text,
  p_model text,
  p_plate text,
  p_price_per_day numeric,
  p_status text,
  p_photo_uri text,
  p_photo_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_brand text := btrim(coalesce(p_brand, ''));
  v_model text := btrim(coalesce(p_model, ''));
  v_plate text := upper(btrim(coalesce(p_plate, '')));
  v_price bigint := round(coalesce(p_price_per_day, 0))::bigint;
  v_status text;
  v_photo_uri text := nullif(btrim(coalesce(p_photo_uri, '')), '');
  v_photo_key text := case
    when p_photo_key in ('xpander', 'avanza') then p_photo_key
    else null
  end;
  v_existing public.cars;
  v_car_id uuid;
  v_plan text;
  v_active int;
begin
  v_owner := public.require_owner();

  if v_brand = '' or v_model = '' then
    raise exception 'Merek dan model wajib diisi.';
  end if;
  if char_length(v_plate) < 4 then
    raise exception 'Nomor pelat tidak valid.';
  end if;
  if v_price <= 0 then
    raise exception 'Tarif sewa per hari wajib diisi.';
  end if;

  if exists (
    select 1
    from public.cars c
    where c.business_id = v_owner.business_id
      and upper(c.plate) = v_plate
      and (p_id is null or c.id <> p_id)
  ) then
    raise exception 'Nomor pelat sudah terdaftar di armada.';
  end if;

  if p_id is null then
    select b.plan into v_plan
    from public.businesses b
    where b.id = v_owner.business_id
    for update;

    if v_plan = 'free' then
      select count(*) into v_active
      from public.cars c
      where c.business_id = v_owner.business_id
        and c.status <> 'arsip';
      if v_active >= 5 then
        raise exception 'Paket Free hanya mendukung 5 mobil aktif. Upgrade ke Pro untuk menambah mobil.';
      end if;
    end if;

    v_status := case
      when p_status in ('tersedia', 'servis') then p_status
      else 'tersedia'
    end;

    insert into public.cars (
      business_id, brand, model, plate, price_per_day, status, photo_uri, photo_key
    ) values (
      v_owner.business_id, v_brand, v_model, v_plate, v_price, v_status,
      v_photo_uri,
      case when v_photo_uri is not null then null else v_photo_key end
    )
    returning id into v_car_id;

    return v_car_id;
  end if;

  select * into v_existing
  from public.cars c
  where c.id = p_id
    and c.business_id = v_owner.business_id;
  if not found then
    raise exception 'Mobil tidak ditemukan.';
  end if;

  v_status := case
    when v_existing.status in ('disewa', 'arsip') then v_existing.status
    when p_status in ('tersedia', 'servis') then p_status
    else v_existing.status
  end;

  update public.cars
    set brand = v_brand,
        model = v_model,
        plate = v_plate,
        price_per_day = v_price,
        status = v_status,
        photo_uri = v_photo_uri,
        photo_key = case
          when v_photo_uri is not null then null
          else coalesce(v_photo_key, v_existing.photo_key)
        end
    where id = v_existing.id;

  return v_existing.id;
end;
$$;

create or replace function public.archive_car(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_car public.cars;
  v_code text;
begin
  v_owner := public.require_owner();

  select * into v_car
  from public.cars c
  where c.id = p_id
    and c.business_id = v_owner.business_id;
  if not found then
    raise exception 'Mobil tidak ditemukan.';
  end if;

  select b.code into v_code
  from public.bookings b
  where b.car_id = v_car.id
    and b.business_id = v_owner.business_id
    and b.status in ('akan_datang', 'sedang_berjalan')
  order by b.created_at desc
  limit 1;
  if v_code is not null then
    raise exception 'Mobil masih punya booking aktif (%). Selesaikan atau batalkan dulu.', v_code;
  end if;

  update public.cars set status = 'arsip' where id = v_car.id;
end;
$$;

create or replace function public.restore_car(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_car public.cars;
  v_plan text;
  v_active int;
begin
  v_owner := public.require_owner();

  select * into v_car
  from public.cars c
  where c.id = p_id
    and c.business_id = v_owner.business_id;
  if not found then
    raise exception 'Mobil tidak ditemukan.';
  end if;

  if v_car.status <> 'arsip' then
    return;
  end if;

  select b.plan into v_plan
  from public.businesses b
  where b.id = v_owner.business_id
  for update;

  if v_plan = 'free' then
    select count(*) into v_active
    from public.cars c
    where c.business_id = v_owner.business_id
      and c.status <> 'arsip';
    if v_active >= 5 then
      raise exception 'Kuota mobil aktif paket Free sudah penuh. Upgrade ke Pro dulu.';
    end if;
  end if;

  update public.cars set status = 'tersedia' where id = v_car.id;
end;
$$;

create or replace function public.set_car_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_car public.cars;
begin
  v_owner := public.require_owner();

  if p_status is null or p_status not in ('tersedia', 'servis') then
    raise exception 'Status mobil tidak dikenal.';
  end if;

  select * into v_car
  from public.cars c
  where c.id = p_id
    and c.business_id = v_owner.business_id;
  if not found then
    raise exception 'Mobil tidak ditemukan.';
  end if;

  if v_car.status = 'disewa' then
    raise exception 'Mobil sedang disewa.';
  end if;
  if v_car.status = 'arsip' then
    raise exception 'Aktifkan kembali mobil dari arsip dulu.';
  end if;

  update public.cars set status = p_status where id = v_car.id;
end;
$$;

-- =====================================================================
-- RPC: pelanggan
-- =====================================================================

create or replace function public.save_customer(
  p_id uuid,
  p_name text,
  p_phone text,
  p_address text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := public.normalize_phone(p_phone);
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
  v_existing public.customers;
  v_customer_id uuid;
begin
  v_user := public.require_active_profile();

  if char_length(v_name) < 2 then
    raise exception 'Nama pelanggan minimal 2 karakter.';
  end if;
  if char_length(v_phone) < 9 then
    raise exception 'Nomor WhatsApp minimal 9 digit.';
  end if;

  if exists (
    select 1
    from public.customers c
    where c.business_id = v_user.business_id
      and c.phone = v_phone
      and (p_id is null or c.id <> p_id)
  ) then
    raise exception 'Nomor WhatsApp sudah terdaftar sebagai pelanggan.';
  end if;

  if p_id is null then
    insert into public.customers (business_id, name, phone, address)
    values (v_user.business_id, v_name, v_phone, v_address)
    returning id into v_customer_id;
    return v_customer_id;
  end if;

  select * into v_existing
  from public.customers c
  where c.id = p_id
    and c.business_id = v_user.business_id;
  if not found then
    raise exception 'Pelanggan tidak ditemukan.';
  end if;

  update public.customers
    set name = v_name,
        phone = v_phone,
        address = v_address
    where id = v_existing.id;

  return v_existing.id;
end;
$$;

create or replace function public.toggle_blacklist(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_customer public.customers;
begin
  v_owner := public.require_owner();

  select * into v_customer
  from public.customers c
  where c.id = p_id
    and c.business_id = v_owner.business_id;
  if not found then
    raise exception 'Pelanggan tidak ditemukan.';
  end if;

  update public.customers
    set is_blacklisted = not v_customer.is_blacklisted
    where id = v_customer.id;
end;
$$;

-- =====================================================================
-- RPC: booking & pembayaran
-- =====================================================================

create or replace function public.create_booking(
  p_car_id uuid,
  p_customer_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_lock uuid;
  v_car public.cars;
  v_customer public.customers;
  v_days int;
  v_subtotal bigint;
  v_max_code int;
  v_code text;
  v_booking_id uuid;
begin
  v_user := public.require_active_profile();

  -- Kunci baris bisnis agar pembuatan kode booking berurutan.
  select b.id into v_lock
  from public.businesses b
  where b.id = v_user.business_id
  for update;

  select * into v_car
  from public.cars c
  where c.id = p_car_id
    and c.business_id = v_user.business_id;
  if not found then
    raise exception 'Pilih mobil terlebih dahulu.';
  end if;

  select * into v_customer
  from public.customers c
  where c.id = p_customer_id
    and c.business_id = v_user.business_id;
  if not found then
    raise exception 'Pilih pelanggan terlebih dahulu.';
  end if;

  if coalesce(v_customer.is_blacklisted, false) then
    raise exception 'Pelanggan berstatus blacklist. Hapus blacklist terlebih dahulu.';
  end if;

  if p_start_at is null or p_end_at is null or p_end_at <= p_start_at then
    raise exception 'Tanggal kembali harus setelah tanggal ambil.';
  end if;

  if p_start_at < now() - interval '24 hours' then
    raise exception 'Tanggal ambil tidak boleh di masa lalu.';
  end if;

  if v_car.status in ('servis', 'arsip') then
    raise exception 'Mobil tidak tersedia pada jadwal tersebut.';
  end if;

  if exists (
    select 1
    from public.bookings b
    where b.business_id = v_user.business_id
      and b.car_id = v_car.id
      and b.status in ('akan_datang', 'sedang_berjalan')
      and p_start_at < b.end_at
      and b.start_at < p_end_at
  ) then
    raise exception 'Mobil tidak tersedia pada jadwal tersebut.';
  end if;

  v_days := greatest(
    1,
    round((extract(epoch from (p_end_at - p_start_at)) / 86400.0)::numeric)
  )::int;
  v_subtotal := v_days * v_car.price_per_day;

  select coalesce(
    max(nullif(regexp_replace(b.code, '[^0-9]', '', 'g'), '')::int),
    0
  )
    into v_max_code
  from public.bookings b
  where b.business_id = v_user.business_id;

  v_code := 'BK-' || lpad((v_max_code + 1)::text, 3, '0');

  insert into public.bookings (
    business_id, code, car_id, customer_id, start_at, end_at,
    duration_days, price_per_day, rental_subtotal, total_bill,
    status, notes, created_by
  ) values (
    v_user.business_id, v_code, v_car.id, v_customer.id, p_start_at, p_end_at,
    v_days, v_car.price_per_day, v_subtotal, v_subtotal,
    'akan_datang', nullif(btrim(coalesce(p_notes, '')), ''), v_user.id
  )
  returning id into v_booking_id;

  return v_booking_id;
end;
$$;

create or replace function public.add_payment(
  p_booking_id uuid,
  p_amount numeric,
  p_method text,
  p_date timestamptz,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_booking public.bookings;
  v_amount bigint := round(coalesce(p_amount, 0))::bigint;
  v_paid bigint;
  v_refunds bigint;
  v_extra_fee bigint;
  v_bill_due bigint;
  v_bill_paid bigint;
  v_remaining bigint;
  v_type text;
  v_payment_id uuid;
begin
  v_user := public.require_active_profile();

  select * into v_booking
  from public.bookings b
  where b.id = p_booking_id
    and b.business_id = v_user.business_id
  for update;
  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  if v_booking.status = 'batal' then
    raise exception 'Booking yang dibatalkan tidak dapat menerima pembayaran.';
  end if;

  if v_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari Rp0.';
  end if;

  if p_method is null or p_method not in ('transfer', 'tunai', 'qris') then
    raise exception 'Metode pembayaran tidak dikenal.';
  end if;

  select
    coalesce(sum(case when p.type in ('dp', 'pelunasan') then p.amount else 0 end), 0)::bigint,
    coalesce(sum(case when p.type = 'refund' then p.amount else 0 end), 0)::bigint
    into v_paid, v_refunds
  from public.payments p
  where p.booking_id = v_booking.id;

  v_extra_fee := case
    when v_booking.status = 'batal' then 0
    else coalesce(v_booking.checkin_extra_fee, 0)
  end;
  v_bill_due := v_booking.total_bill + v_extra_fee;
  v_bill_paid := greatest(0, v_paid - v_refunds);
  v_remaining := greatest(0, v_bill_due - v_bill_paid);

  if v_remaining <= 0 then
    raise exception 'Tagihan booking ini sudah lunas.';
  end if;

  if v_amount > v_remaining then
    raise exception 'Nominal melebihi sisa tagihan (%).', public.format_rupiah(v_remaining);
  end if;

  v_type := case when v_amount >= v_remaining then 'pelunasan' else 'dp' end;

  insert into public.payments (
    business_id, booking_id, type, amount, method, date, note
  ) values (
    v_user.business_id, v_booking.id, v_type, v_amount, p_method,
    coalesce(p_date, now()), nullif(btrim(coalesce(p_note, '')), '')
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

create or replace function public.cancel_booking(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_booking public.bookings;
  v_paid bigint;
  v_refunds bigint;
  v_bill_paid bigint;
begin
  v_user := public.require_active_profile();

  select * into v_booking
  from public.bookings b
  where b.id = p_id
    and b.business_id = v_user.business_id
  for update;
  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  if v_booking.status <> 'akan_datang' then
    if v_booking.status = 'sedang_berjalan' then
      raise exception 'Booking sedang berjalan. Selesaikan lewat check-in.';
    end if;
    raise exception 'Booking ini tidak dapat dibatalkan.';
  end if;

  select
    coalesce(sum(case when p.type in ('dp', 'pelunasan') then p.amount else 0 end), 0)::bigint,
    coalesce(sum(case when p.type = 'refund' then p.amount else 0 end), 0)::bigint
    into v_paid, v_refunds
  from public.payments p
  where p.booking_id = v_booking.id;

  v_bill_paid := greatest(0, v_paid - v_refunds);

  update public.bookings
    set status = 'batal',
        cancelled_at = now(),
        cancel_reason = coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'Dibatalkan')
    where id = v_booking.id;

  if v_bill_paid > 0 then
    insert into public.payments (
      business_id, booking_id, type, amount, method, date, note
    ) values (
      v_user.business_id, v_booking.id, 'refund', v_bill_paid, 'transfer', now(),
      'Pengembalian dana pembatalan'
    );
  end if;
end;
$$;

create or replace function public.checkout_booking(
  p_id uuid,
  p_odometer numeric,
  p_fuel_percent numeric,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_booking public.bookings;
  v_odometer int;
  v_fuel int;
begin
  v_user := public.require_active_profile();

  select * into v_booking
  from public.bookings b
  where b.id = p_id
    and b.business_id = v_user.business_id
  for update;
  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  if v_booking.status <> 'akan_datang' then
    raise exception 'Hanya booking berstatus Akan Datang yang dapat di-check-out.';
  end if;

  if p_odometer is not null then
    if p_odometer < 0 then
      raise exception 'Odometer tidak boleh negatif.';
    end if;
    v_odometer := round(p_odometer)::int;
  end if;

  if p_fuel_percent is not null then
    v_fuel := greatest(0, least(100, round(p_fuel_percent)))::int;
  end if;

  update public.bookings
    set status = 'sedang_berjalan',
        checkout_at = now(),
        checkout_odometer = v_odometer,
        checkout_fuel_percent = v_fuel,
        checkout_notes = nullif(btrim(coalesce(p_notes, '')), '')
    where id = v_booking.id;

  update public.cars
    set status = 'disewa'
    where id = v_booking.car_id
      and business_id = v_user.business_id;
end;
$$;

create or replace function public.checkin_booking(
  p_id uuid,
  p_odometer numeric,
  p_fuel_percent numeric,
  p_notes text,
  p_extra_fee numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users;
  v_booking public.bookings;
  v_odometer int;
  v_fuel int;
  v_extra_fee bigint := round(coalesce(p_extra_fee, 0))::bigint;
begin
  v_user := public.require_active_profile();

  select * into v_booking
  from public.bookings b
  where b.id = p_id
    and b.business_id = v_user.business_id
  for update;
  if not found then
    raise exception 'Booking tidak ditemukan.';
  end if;

  if v_booking.status <> 'sedang_berjalan' then
    raise exception 'Hanya booking Sedang Berjalan yang dapat di-check-in.';
  end if;

  if p_odometer is not null then
    v_odometer := round(p_odometer)::int;
    if v_booking.checkout_odometer is not null
      and v_odometer < v_booking.checkout_odometer then
      raise exception 'Odometer akhir tidak boleh kurang dari odometer check-out (% km).',
        v_booking.checkout_odometer;
    end if;
  end if;

  if v_extra_fee < 0 then
    raise exception 'Biaya tambahan tidak boleh negatif.';
  end if;

  if p_fuel_percent is not null then
    v_fuel := greatest(0, least(100, round(p_fuel_percent)))::int;
  end if;

  update public.bookings
    set status = 'selesai',
        checkin_at = now(),
        checkin_odometer = v_odometer,
        checkin_fuel_percent = v_fuel,
        checkin_notes = nullif(btrim(coalesce(p_notes, '')), ''),
        checkin_extra_fee = greatest(0, v_extra_fee)
    where id = v_booking.id;

  update public.cars
    set status = 'tersedia'
    where id = v_booking.car_id
      and business_id = v_user.business_id;
end;
$$;

-- =====================================================================
-- RPC: tim
-- =====================================================================

create or replace function public.create_employee(
  p_name text,
  p_email text,
  p_password text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_owner public.users;
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_password text := coalesce(p_password, '');
  v_plan text;
  v_max_users int;
  v_active_users int;
  v_new_id uuid := gen_random_uuid();
begin
  v_owner := public.require_owner();

  if char_length(v_name) < 2 then
    raise exception 'Nama karyawan minimal 2 karakter.';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Format email tidak valid.';
  end if;
  if char_length(v_password) < 6 then
    raise exception 'Kata sandi minimal 6 karakter.';
  end if;

  if exists (select 1 from public.users u where lower(u.email) = v_email)
    or exists (select 1 from auth.users au where lower(au.email) = v_email) then
    raise exception 'Email sudah dipakai akun lain.';
  end if;

  select b.plan into v_plan
  from public.businesses b
  where b.id = v_owner.business_id
  for update;
  v_max_users := case when v_plan = 'free' then 1 else 5 end;

  select count(*) into v_active_users
  from public.users u
  where u.business_id = v_owner.business_id
    and u.status = 'aktif';

  if v_active_users >= v_max_users then
    if v_max_users = 1 then
      raise exception 'Paket Free hanya untuk 1 pengguna (pemilik). Upgrade ke Pro untuk menambah karyawan.';
    end if;
    raise exception 'Batas 5 pengguna paket Pro sudah tercapai.';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_new_id,
    'authenticated',
    'authenticated',
    v_email,
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', v_name),
    now(),
    now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    v_new_id,
    v_new_id::text,
    jsonb_build_object(
      'sub', v_new_id::text,
      'email', v_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(), now(), now()
  );

  insert into public.users (
    id, business_id, name, email, phone, role, status, created_at
  ) values (
    v_new_id, v_owner.business_id, v_name, v_email, null, 'employee', 'aktif', now()
  );

  return v_new_id;
end;
$$;

create or replace function public.set_user_status(
  p_user_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
  v_target public.users;
  v_plan text;
  v_max_users int;
  v_active_users int;
begin
  v_owner := public.require_owner();

  if p_status is null or p_status not in ('aktif', 'nonaktif') then
    raise exception 'Status pengguna tidak dikenal.';
  end if;

  if v_owner.id = p_user_id then
    raise exception 'Anda tidak dapat menonaktifkan akun sendiri.';
  end if;

  select * into v_target
  from public.users u
  where u.id = p_user_id
    and u.business_id = v_owner.business_id;
  if not found then
    raise exception 'Karyawan tidak ditemukan.';
  end if;

  if v_target.role = 'owner' then
    raise exception 'Akun pemilik tidak dapat diubah.';
  end if;

  if p_status = 'aktif' and v_target.status <> 'aktif' then
    select b.plan into v_plan
    from public.businesses b
    where b.id = v_owner.business_id
    for update;
    v_max_users := case when v_plan = 'free' then 1 else 5 end;

    select count(*) into v_active_users
    from public.users u
    where u.business_id = v_owner.business_id
      and u.status = 'aktif';
    if v_active_users >= v_max_users then
      raise exception 'Batas pengguna paket sudah tercapai. Upgrade paket dulu.';
    end if;
  end if;

  update public.users
    set status = p_status
    where id = p_user_id;
end;
$$;

-- =====================================================================
-- Data demo Rental Budi (dipakai seed.sql dan reset_demo)
-- =====================================================================

create or replace function public.install_demo_business(p_mode text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_biz uuid := 'b0000000-0000-4000-8000-000000000001';
  v_budi uuid := 'a0000000-0000-4000-8000-000000000001';
  v_dedi uuid := 'a0000000-0000-4000-8000-000000000002';
  v_rina uuid := 'a0000000-0000-4000-8000-000000000003';
begin
  if p_mode is null or p_mode not in ('free', 'pro') then
    raise exception 'Paket tidak dikenal.';
  end if;

  -- Hapus data transaksi & master lama milik bisnis demo
  delete from public.payments where business_id = v_biz;
  delete from public.bookings where business_id = v_biz;
  delete from public.cars where business_id = v_biz;
  delete from public.customers where business_id = v_biz;

  -- Hapus karyawan tambahan (akun auth + profil)
  delete from auth.identities
   where user_id in (
     select u.id from public.users u
     where u.business_id = v_biz
       and u.id not in (v_budi, v_dedi, v_rina)
   );
  delete from auth.users
   where id in (
     select u.id from public.users u
     where u.business_id = v_biz
       and u.id not in (v_budi, v_dedi, v_rina)
   );
  delete from public.users where business_id = v_biz;

  insert into public.businesses (
    id, name, city, address, postal_code, whatsapp, email, logo_uri,
    logo_initials, plan, created_at
  ) values (
    v_biz, 'Rental Budi', 'Jakarta Selatan',
    'Jl. Kemang Raya No. 18, Mampang Prapatan', '12730',
    '081234567890', 'halo@rentalbudi.id', null, 'RB', p_mode,
    public.demo_at(-60, 10, 0)
  )
  on conflict (id) do update set
    name = excluded.name,
    city = excluded.city,
    address = excluded.address,
    postal_code = excluded.postal_code,
    whatsapp = excluded.whatsapp,
    email = excluded.email,
    logo_uri = null,
    logo_initials = excluded.logo_initials,
    plan = excluded.plan,
    created_at = excluded.created_at;

  -- Siapkan ulang akun auth demo (kata sandi: rentalku123)
  update auth.users
    set email = 'reset-' || id::text || '@rentalku.invalid',
        updated_at = now()
    where id in (v_budi, v_dedi, v_rina);
  delete from auth.identities where user_id in (v_budi, v_dedi, v_rina);

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
  (
    '00000000-0000-0000-0000-000000000000', v_budi, 'authenticated', 'authenticated',
    'budi@rentalbudi.id',
    extensions.crypt('rentalku123', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"name":"Budi Santoso"}'::jsonb,
    public.demo_at(-60, 10, 0), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_dedi, 'authenticated', 'authenticated',
    'dedi@rentalbudi.id',
    extensions.crypt('rentalku123', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"name":"Dedi Kurniawan"}'::jsonb,
    public.demo_at(-45, 9, 15), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_rina, 'authenticated', 'authenticated',
    'rina@rentalbudi.id',
    extensions.crypt('rentalku123', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"name":"Rina Wulandari"}'::jsonb,
    public.demo_at(-21, 13, 0), now(), '', '', '', ''
  )
  on conflict (id) do update set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at,
    raw_app_meta_data = excluded.raw_app_meta_data,
    raw_user_meta_data = excluded.raw_user_meta_data,
    updated_at = excluded.updated_at,
    confirmation_token = '',
    recovery_token = '',
    email_change_token_new = '',
    email_change = '';

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values
  (
    gen_random_uuid(), v_budi, v_budi::text,
    jsonb_build_object('sub', v_budi::text, 'email', 'budi@rentalbudi.id',
      'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  ),
  (
    gen_random_uuid(), v_dedi, v_dedi::text,
    jsonb_build_object('sub', v_dedi::text, 'email', 'dedi@rentalbudi.id',
      'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  ),
  (
    gen_random_uuid(), v_rina, v_rina::text,
    jsonb_build_object('sub', v_rina::text, 'email', 'rina@rentalbudi.id',
      'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  );

  insert into public.users (
    id, business_id, name, email, phone, role, status, created_at
  ) values
  (
    v_budi, v_biz, 'Budi Santoso', 'budi@rentalbudi.id', '081234567890',
    'owner', 'aktif', public.demo_at(-60, 10, 0)
  ),
  (
    v_dedi, v_biz, 'Dedi Kurniawan', 'dedi@rentalbudi.id', '081298765432',
    'employee', case when p_mode = 'free' then 'nonaktif' else 'aktif' end,
    public.demo_at(-45, 9, 15)
  ),
  (
    v_rina, v_biz, 'Rina Wulandari', 'rina@rentalbudi.id', '081377788899',
    'employee', case when p_mode = 'free' then 'nonaktif' else 'aktif' end,
    public.demo_at(-21, 13, 0)
  );

  insert into public.cars (
    id, business_id, brand, model, plate, price_per_day, status,
    photo_uri, photo_key, created_at
  ) values
  (
    'c0000000-0000-4000-8000-000000000001', v_biz, 'Mitsubishi', 'Xpander',
    'B 1455 TYZ', 425000, 'disewa', null, 'xpander', public.demo_at(-58, 10, 0)
  ),
  (
    'c0000000-0000-4000-8000-000000000002', v_biz, 'Toyota', 'Avanza',
    'B 2210 KJU', 350000, 'tersedia', null, 'avanza', public.demo_at(-52, 11, 0)
  ),
  (
    'c0000000-0000-4000-8000-000000000003', v_biz, 'Honda', 'Brio',
    'B 8891 WQA', 275000, 'tersedia', null, null, public.demo_at(-40, 9, 0)
  ),
  (
    'c0000000-0000-4000-8000-000000000004', v_biz, 'Toyota', 'Innova Zenix',
    'B 1777 RFS', 550000, 'disewa', null, null, public.demo_at(-35, 14, 0)
  ),
  (
    'c0000000-0000-4000-8000-000000000005', v_biz, 'Daihatsu', 'Xenia',
    'B 1234 ABC', 320000, 'servis', null, null, public.demo_at(-30, 10, 0)
  );

  insert into public.customers (
    id, business_id, name, phone, address, is_blacklisted, created_at
  ) values
  (
    'd0000000-0000-4000-8000-000000000001', v_biz, 'Reza Mahendra', '081388214400',
    'Jl. Bangka Raya No. 9, Mampang Prapatan, Jakarta Selatan', false,
    public.demo_at(-80, 11, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000002', v_biz, 'Siti Rahmawati', '081211223344',
    'Jl. Kemang Selatan No. 21, Jakarta Selatan', false, public.demo_at(-65, 9, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000003', v_biz, 'Andi Pratama', '085612345678',
    'Jl. Margonda Raya No. 55, Depok', false, public.demo_at(-50, 15, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000004', v_biz, 'Dewi Lestari', '081987654321',
    'Apartemen Kalibata City Tower B, Pancoran', false, public.demo_at(-42, 10, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000005', v_biz, 'Budi Hartono', '081355566677',
    'Jl. Lenteng Agung Raya No. 12, Jagakarsa', false, public.demo_at(-28, 13, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000006', v_biz, 'Maya Sari', '081277788899',
    'Jl. Cipete Raya No. 7, Cilandak', false, public.demo_at(-18, 16, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000007', v_biz, 'Rizky Firmansyah', '082112345678',
    'Jl. Pejaten Raya No. 33, Pasar Minggu', false, public.demo_at(-25, 12, 0)
  ),
  (
    'd0000000-0000-4000-8000-000000000008', v_biz, 'Tono Wijaya', '081900011122',
    'Jl. Tebet Barat Dalam No. 4, Tebet', true, public.demo_at(-22, 10, 0)
  );

  insert into public.bookings (
    id, business_id, code, car_id, customer_id, start_at, end_at,
    duration_days, price_per_day, rental_subtotal, total_bill, status, notes,
    created_at, created_by,
    checkout_at, checkout_odometer, checkout_fuel_percent, checkout_notes,
    checkin_at, checkin_odometer, checkin_fuel_percent, checkin_notes,
    checkin_extra_fee, cancelled_at, cancel_reason
  ) values
  (
    'e0000000-0000-4000-8000-000000000001', v_biz, 'BK-001',
    'c0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001',
    public.demo_at(-1, 9, 0), public.demo_at(2, 9, 0),
    3, 425000, 1275000, 1275000, 'sedang_berjalan',
    'Antar ke Bandara Soekarno-Hatta, konfirmasi 2 jam sebelum.',
    public.demo_at(-3, 10, 0), v_budi,
    public.demo_at(-1, 9, 5), 42350, 100, null,
    null, null, null, null, 0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000002', v_biz, 'BK-002',
    'c0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000004',
    public.demo_at(-1, 10, 0), public.demo_at(1, 10, 0),
    2, 550000, 1100000, 1100000, 'sedang_berjalan', 'Lepas kunci.',
    public.demo_at(-2, 13, 0), v_budi,
    public.demo_at(-1, 10, 0), 28110, 90, null,
    null, null, null, null, 0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000003', v_biz, 'BK-003',
    'c0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000003',
    public.demo_at(1, 9, 0), public.demo_at(3, 9, 0),
    2, 350000, 700000, 700000, 'akan_datang', 'Ambil sendiri di kantor.',
    public.demo_at(-1, 14, 0), v_budi,
    null, null, null, null, null, null, null, null, 0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000004', v_biz, 'BK-004',
    'c0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000002',
    public.demo_at(2, 10, 0), public.demo_at(4, 10, 0),
    2, 275000, 550000, 550000, 'akan_datang', null,
    public.demo_at(-1, 11, 0), v_budi,
    null, null, null, null, null, null, null, null, 0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000005', v_biz, 'BK-005',
    'c0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000006',
    public.demo_at(4, 9, 0), public.demo_at(6, 9, 0),
    2, 350000, 700000, 700000, 'akan_datang',
    'Menunggu pembayaran dari pelanggan.',
    public.demo_at(-1, 16, 0), v_budi,
    null, null, null, null, null, null, null, null, 0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000006', v_biz, 'BK-006',
    'c0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000005',
    public.demo_at(-8, 9, 0), public.demo_at(-5, 9, 0),
    3, 425000, 1275000, 1275000, 'selesai', null,
    public.demo_at(-10, 10, 0), v_budi,
    public.demo_at(-8, 9, 0), 41200, 100, null,
    public.demo_at(-5, 11, 0), 42220, 85, 'Terlambat 2 jam, BBM kurang.',
    100000, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000007', v_biz, 'BK-007',
    'c0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000007',
    public.demo_at(-14, 9, 0), public.demo_at(-11, 9, 0),
    3, 275000, 825000, 825000, 'selesai', null,
    public.demo_at(-15, 10, 0), v_budi,
    public.demo_at(-14, 9, 0), 18900, 100, null,
    public.demo_at(-11, 9, 0), 19780, 100, null,
    0, null, null
  ),
  (
    'e0000000-0000-4000-8000-000000000008', v_biz, 'BK-008',
    'c0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000008',
    public.demo_at(-3, 9, 0), public.demo_at(-1, 9, 0),
    2, 550000, 1100000, 1100000, 'batal', null,
    public.demo_at(-5, 10, 0), v_budi,
    null, null, null, null, null, null, null, null, 0,
    public.demo_at(-4, 11, 0), 'Pelanggan membatalkan'
  ),
  (
    'e0000000-0000-4000-8000-000000000009', v_biz, 'BK-009',
    'c0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001',
    public.demo_at(4, 9, 0), public.demo_at(7, 9, 0),
    3, 425000, 1275000, 1275000, 'akan_datang',
    'Perpanjangan setelah trip bandara.',
    public.demo_at(-1, 15, 0), v_budi,
    null, null, null, null, null, null, null, null, 0, null, null
  );

  insert into public.payments (
    id, business_id, booking_id, type, amount, method, date, note
  ) values
  (
    'f0000000-0000-4000-8000-000000000001', v_biz,
    'e0000000-0000-4000-8000-000000000001', 'dp', 637500, 'transfer',
    public.demo_at(-3, 10, 0), 'Pembayaran awal 50%'
  ),
  (
    'f0000000-0000-4000-8000-000000000002', v_biz,
    'e0000000-0000-4000-8000-000000000001', 'pelunasan', 637500, 'transfer',
    public.demo_at(-3, 11, 0), 'Pelunasan sebelum check-out'
  ),
  (
    'f0000000-0000-4000-8000-000000000003', v_biz,
    'e0000000-0000-4000-8000-000000000002', 'dp', 550000, 'transfer',
    public.demo_at(-2, 13, 0), 'Pembayaran awal 50%'
  ),
  (
    'f0000000-0000-4000-8000-000000000004', v_biz,
    'e0000000-0000-4000-8000-000000000003', 'dp', 350000, 'transfer',
    public.demo_at(-1, 14, 0), 'Pembayaran awal 50%'
  ),
  (
    'f0000000-0000-4000-8000-000000000005', v_biz,
    'e0000000-0000-4000-8000-000000000004', 'pelunasan', 550000, 'qris',
    public.demo_at(-1, 11, 0), 'Lunas di muka'
  ),
  (
    'f0000000-0000-4000-8000-000000000006', v_biz,
    'e0000000-0000-4000-8000-000000000006', 'dp', 637500, 'transfer',
    public.demo_at(-10, 10, 0), 'Pembayaran awal 50%'
  ),
  (
    'f0000000-0000-4000-8000-000000000007', v_biz,
    'e0000000-0000-4000-8000-000000000006', 'pelunasan', 737500, 'transfer',
    public.demo_at(-9, 9, 0), 'Pelunasan + biaya tambahan'
  ),
  (
    'f0000000-0000-4000-8000-000000000008', v_biz,
    'e0000000-0000-4000-8000-000000000007', 'pelunasan', 825000, 'transfer',
    public.demo_at(-15, 10, 0), 'Lunas di muka'
  ),
  (
    'f0000000-0000-4000-8000-000000000009', v_biz,
    'e0000000-0000-4000-8000-000000000008', 'dp', 550000, 'transfer',
    public.demo_at(-5, 10, 0), 'Pembayaran awal 50%'
  ),
  (
    'f0000000-0000-4000-8000-000000000010', v_biz,
    'e0000000-0000-4000-8000-000000000008', 'refund', 550000, 'transfer',
    public.demo_at(-4, 11, 0), 'Pengembalian dana pembatalan'
  ),
  (
    'f0000000-0000-4000-8000-000000000011', v_biz,
    'e0000000-0000-4000-8000-000000000009', 'dp', 637500, 'transfer',
    public.demo_at(-1, 15, 0), 'Pembayaran awal 50%'
  );
end;
$$;

create or replace function public.reset_demo(p_mode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner public.users;
begin
  v_owner := public.require_owner();

  if v_owner.business_id <> 'b0000000-0000-4000-8000-000000000001'::uuid then
    raise exception 'Reset demo hanya tersedia untuk data contoh Rental Budi.';
  end if;
  if p_mode is null or p_mode not in ('free', 'pro') then
    raise exception 'Paket tidak dikenal.';
  end if;

  perform public.install_demo_business(p_mode);
end;
$$;

-- =====================================================================
-- Hak akses fungsi
-- =====================================================================

revoke all on function public.install_demo_business(text) from public, anon, authenticated;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
grant execute on function public.update_my_profile(text, text, text) to authenticated;
grant execute on function public.update_business(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.set_business_plan(text) to authenticated;
grant execute on function public.save_car(uuid, text, text, text, numeric, text, text, text) to authenticated;
grant execute on function public.archive_car(uuid) to authenticated;
grant execute on function public.restore_car(uuid) to authenticated;
grant execute on function public.set_car_status(uuid, text) to authenticated;
grant execute on function public.save_customer(uuid, text, text, text) to authenticated;
grant execute on function public.toggle_blacklist(uuid) to authenticated;
grant execute on function public.create_booking(uuid, uuid, timestamptz, timestamptz, text) to authenticated;
grant execute on function public.add_payment(uuid, numeric, text, timestamptz, text) to authenticated;
grant execute on function public.cancel_booking(uuid, text) to authenticated;
grant execute on function public.checkout_booking(uuid, numeric, numeric, text) to authenticated;
grant execute on function public.checkin_booking(uuid, numeric, numeric, text, numeric) to authenticated;
grant execute on function public.create_employee(text, text, text) to authenticated;
grant execute on function public.set_user_status(uuid, text) to authenticated;
grant execute on function public.reset_demo(text) to authenticated;




