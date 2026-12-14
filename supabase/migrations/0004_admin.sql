-- Pusat admin: pengaturan aplikasi, statistik, dan batas pendaftaran yang bisa diubah.
-- Jalankan setelah 0003. Aman dijalankan berulang.

-- 1. Pengaturan aplikasi (satu baris)
create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  max_users int not null default 10000 check (max_users between 1 and 50000),
  registration_enabled boolean not null default true,
  announcement text not null default '' check (char_length(announcement) <= 300),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

alter table public.app_settings enable row level security;

drop policy if exists "app_settings: semua boleh baca" on public.app_settings;
create policy "app_settings: semua boleh baca" on public.app_settings
  for select to anon, authenticated using (true);

drop policy if exists "app_settings: admin ubah" on public.app_settings;
create policy "app_settings: admin ubah" on public.app_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;

-- 2. Batas pendaftaran kini dibaca dari app_settings (bawaan 10.000, bisa ditutup manual)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max int;
  v_enabled boolean;
begin
  select max_users, registration_enabled into v_max, v_enabled
  from public.app_settings where id = 1;
  v_max := coalesce(v_max, 10000);
  v_enabled := coalesce(v_enabled, true);

  if not v_enabled or (select count(*) from public.profiles) >= v_max then
    raise exception 'REGISTRATION_FULL: pendaftaran ditutup atau kuota penuh';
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

create or replace function public.registration_open()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select registration_enabled from public.app_settings where id = 1), true)
     and (select count(*) from public.profiles)
         < coalesce((select max_users from public.app_settings where id = 1), 10000);
$$;

-- 3. Statistik ringkas untuk admin (hanya angka agregat, tanpa data pribadi)
create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  return json_build_object(
    'total_users', (select count(*) from public.profiles),
    'new_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'active_7d', (select count(distinct user_id) from public.daily_progress where updated_at >= now() - interval '7 days'),
    'db_mb', round(pg_database_size(current_database()) / 1048576.0, 1)
  );
end;
$$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
