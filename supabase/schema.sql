-- Pahala Bakery App — skema awal Tahap 1 (master data)
create extension if not exists "pgcrypto";

create type user_role as enum ('OWNER','KEPALA_CREW','KEPALA_BAKER','ASST_KEPALA_BAKER','CREW_OUTLET');
create type location_type as enum ('PRODUKSI','OUTLET','MITRA');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  username text unique not null,
  role user_role not null default 'CREW_OUTLET',
  -- izin tugas dipilih Owner per akun (lihat src/lib/permissions.ts)
  permissions text[] not null default '{}',
  location_id uuid,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table locations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  type location_type not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table profiles add foreign key (location_id) references locations(id);
-- Hanya boleh ada SATU lokasi produksi (Central Kitchen)
create unique index one_production_location on locations(type) where type = 'PRODUKSI';

create table products (
  id uuid primary key default gen_random_uuid(),
  sku text unique,
  name text not null,
  category text,
  unit text not null default 'pcs',
  shelf_life_days int not null default 3,
  safety_days int not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- RLS: semua user login boleh baca; hanya OWNER boleh ubah master data & pengguna
create or replace function is_admin() returns boolean language sql stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'OWNER' and active)
$$;

alter table profiles enable row level security;
alter table locations enable row level security;
alter table products enable row level security;

create policy "read profiles" on profiles for select to authenticated using (true);
create policy "admin write profiles" on profiles for all to authenticated using (is_admin()) with check (is_admin());
create policy "read locations" on locations for select to authenticated using (true);
create policy "admin write locations" on locations for all to authenticated using (is_admin()) with check (is_admin());
create policy "read products" on products for select to authenticated using (true);
create policy "admin write products" on products for all to authenticated using (is_admin()) with check (is_admin());
