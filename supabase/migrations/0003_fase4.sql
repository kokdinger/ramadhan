-- Fase 4: tanggal mulai khatam + kalender Hijriah yang bisa diatur admin.
-- Jalankan setelah 0001 dan 0002. Aman dijalankan berulang.

-- 1. Tanggal mulai khatam per pengguna
alter table public.profiles add column if not exists khatam_mulai date;

-- 2. Admin. Tabel tanpa policy = tidak bisa diakses dari klien (hanya SQL Editor).
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. Override kalender Hijriah (sedikit baris; JSON statis tetap jadi nilai bawaan)
create table if not exists public.hijri_months (
  year int not null check (year between 1400 and 1600),
  month int not null check (month between 1 and 12),
  name text not null,
  start_gregorian date not null,
  length int not null check (length in (29, 30)),
  confirmed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (year, month)
);

alter table public.hijri_months enable row level security;

drop policy if exists "hijri_months: semua boleh baca" on public.hijri_months;
create policy "hijri_months: semua boleh baca" on public.hijri_months
  for select to anon, authenticated using (true);

drop policy if exists "hijri_months: admin tambah" on public.hijri_months;
create policy "hijri_months: admin tambah" on public.hijri_months
  for insert to authenticated with check (public.is_admin());

drop policy if exists "hijri_months: admin ubah" on public.hijri_months;
create policy "hijri_months: admin ubah" on public.hijri_months
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "hijri_months: admin hapus" on public.hijri_months;
create policy "hijri_months: admin hapus" on public.hijri_months
  for delete to authenticated using (public.is_admin());

grant select on public.hijri_months to anon, authenticated;
grant insert, update, delete on public.hijri_months to authenticated;

-- 4. Jadikan akun Anda admin (ganti email, jalankan sendiri di SQL Editor):
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'EMAIL_ANDA@contoh.com'
-- on conflict do nothing;
