-- Pahala Bakery App — Migration
-- Jalankan sekali di SQL Editor Supabase

-- ── Tabel pengguna ───────────────────────────────────────────────────────────
create table if not exists app_users (
  id          text primary key,
  name        text        not null,
  username    text        not null,
  role        text        not null,
  placement   text        not null default '',
  perms       jsonb       not null default '[]',
  active      boolean     not null default true,
  created_at  timestamptz not null default now()
);

create unique index if not exists app_users_username_lower
  on app_users (lower(username));

-- ── Tabel PIN ────────────────────────────────────────────────────────────────
create table if not exists app_pins (
  user_id  text primary key references app_users(id) on delete cascade,
  pin      text not null default '123456'
);

-- ── Row Level Security (buka akses untuk app internal) ───────────────────────
alter table app_users enable row level security;
alter table app_pins  enable row level security;

create policy "app_users: baca semua"  on app_users for select using (true);
create policy "app_users: tulis semua" on app_users for insert with check (true);
create policy "app_users: ubah semua"  on app_users for update using (true);
create policy "app_users: hapus semua" on app_users for delete using (true);

create policy "app_pins: baca semua"  on app_pins for select using (true);
create policy "app_pins: tulis semua" on app_pins for insert with check (true);
create policy "app_pins: ubah semua"  on app_pins for update using (true);

-- ── Grant akses ke role anon dan authenticated ───────────────────────────────
grant select, insert, update, delete on app_users to anon, authenticated;
grant select, insert, update on app_pins to anon, authenticated;

-- ── Seed: Owner utama ────────────────────────────────────────────────────────
-- Ganti nama/username sesuai kebutuhan. PIN default: 123456
insert into app_users (id, name, username, role, placement, perms, active)
values ('seed-owner', 'Pak Irzal', 'irzal', 'SUPER_ADMIN', 'Semua lokasi', '[]', true)
on conflict (id) do nothing;

insert into app_pins (user_id, pin)
values ('seed-owner', '123456')
on conflict (user_id) do nothing;
