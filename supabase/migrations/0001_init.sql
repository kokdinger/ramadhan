-- Ramadan & Tadabbur 30 Hari — migrasi awal
-- Jalankan sekali di Supabase Dashboard > SQL Editor.
-- Hanya fitur paket gratis: tabel, RLS, trigger, fungsi SQL (tanpa Edge Functions).

-- ============================================================
-- 1. TABEL
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  nama text,
  target_khatam_hari int not null default 30
    check (target_khatam_hari between 1 and 365),
  created_at timestamptz not null default now()
);

-- hijri_date menyimpan angka Hijriah sebagai date semu, mis. 1448-09-01.
create table public.daily_progress (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  hijri_date date not null,
  task_id text not null check (char_length(task_id) between 1 and 50),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, hijri_date, task_id)
);

create table public.khatam_log (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  juz int not null check (juz between 1 and 30),
  halaman int not null check (halaman between 1 and 604),
  ayat int check (ayat is null or ayat >= 1),
  created_at timestamptz not null default now()
);

create table public.tadabbur_journal (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  day_number int not null check (day_number between 1 and 30),
  reflection text not null check (char_length(reflection) <= 5000),
  created_at timestamptz not null default now(),
  unique (user_id, day_number)
);

create table public.streaks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_active_date date
);

-- Indeks pendukung query per pengguna
create index daily_progress_user_date_idx on public.daily_progress (user_id, hijri_date);
create index khatam_log_user_date_idx on public.khatam_log (user_id, log_date);

-- ============================================================
-- 2. updated_at otomatis untuk daily_progress
-- ============================================================

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger daily_progress_touch
before update on public.daily_progress
for each row execute function public.touch_updated_at();

-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.daily_progress enable row level security;
alter table public.khatam_log enable row level security;
alter table public.tadabbur_journal enable row level security;
alter table public.streaks enable row level security;

create policy "profiles: milik sendiri" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "daily_progress: milik sendiri" on public.daily_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "khatam_log: milik sendiri" on public.khatam_log
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tadabbur_journal: milik sendiri" on public.tadabbur_journal
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "streaks: milik sendiri" on public.streaks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================
-- 4. SIGNUP: batas 10.000 pengguna + buat profiles & streaks otomatis
-- ============================================================
-- Jika kuota penuh, exception menggagalkan pembuatan akun di auth.users
-- (berlaku juga untuk Google OAuth). Pesan error diawali 'REGISTRATION_FULL'.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.profiles) >= 10000 then
    raise exception 'REGISTRATION_FULL: kuota 10.000 pengguna sudah penuh';
  end if;

  insert into public.profiles (id, email, nama)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'nama',
      new.raw_user_meta_data ->> 'full_name',
      split_part(new.email, '@', 1)
    )
  );

  insert into public.streaks (user_id) values (new.id);

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Cek kuota dari klien (anon boleh memanggil; hanya mengembalikan boolean).
create or replace function public.registration_open()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select count(*) < 10000 from public.profiles;
$$;

grant execute on function public.registration_open() to anon, authenticated;

-- ============================================================
-- 5. GRANT (hak akses Data API; RLS tetap berlaku)
-- ============================================================


grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.daily_progress,
  public.khatam_log,
  public.tadabbur_journal,
  public.streaks
to authenticated;

grant usage, select on all sequences in schema public to authenticated;
