-- Fase 6: premium (kode aktivasi), tracker kustom, konten tadabbur dari database, upload audio.
-- Jalankan setelah 0004. Aman dijalankan berulang.

-- ============================================================
-- 1. app_settings: kontak admin + info premium
-- ============================================================
alter table public.app_settings
  add column if not exists admin_contact text not null default '' check (char_length(admin_contact) <= 200);
alter table public.app_settings
  add column if not exists premium_info text not null default '' check (char_length(premium_info) <= 500);

-- ============================================================
-- 2. Langganan premium + kode aktivasi
-- ============================================================
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  premium_until timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;

drop policy if exists "subscriptions: baca milik sendiri" on public.subscriptions;
create policy "subscriptions: baca milik sendiri" on public.subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
-- Tidak ada policy tulis: perubahan hanya lewat fungsi di bawah.

create table if not exists public.activation_codes (
  id bigserial primary key,
  code text not null unique,
  duration_days int not null check (duration_days between 1 and 3650),
  note text not null default '' check (char_length(note) <= 200),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);
alter table public.activation_codes enable row level security; -- tanpa policy: hanya via fungsi

create table if not exists public.activation_attempts (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists activation_attempts_user_idx on public.activation_attempts (user_id, created_at);
alter table public.activation_attempts enable row level security; -- tanpa policy

create or replace function public.is_premium()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = (select auth.uid()) and premium_until > now()
  );
$$;
revoke all on function public.is_premium() from public, anon;
grant execute on function public.is_premium() to authenticated;

-- Tukar kode. Mengembalikan status (bukan exception) agar percobaan gagal tetap tercatat.
create or replace function public.redeem_activation_code(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_norm text;
  v_row public.activation_codes%rowtype;
  v_until timestamptz;
begin
  if v_uid is null then
    return json_build_object('status', 'unauthenticated');
  end if;

  delete from public.activation_attempts where created_at < now() - interval '1 day';

  if (select count(*) from public.activation_attempts
      where user_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    return json_build_object('status', 'rate_limited');
  end if;

  v_norm := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));

  if char_length(v_norm) <> 16 then
    insert into public.activation_attempts (user_id) values (v_uid);
    return json_build_object('status', 'invalid');
  end if;

  select * into v_row from public.activation_codes
  where replace(code, '-', '') = v_norm
  for update;

  if not found then
    insert into public.activation_attempts (user_id) values (v_uid);
    return json_build_object('status', 'invalid');
  end if;

  if v_row.used_at is not null then
    insert into public.activation_attempts (user_id) values (v_uid);
    return json_build_object('status', 'used');
  end if;

  update public.activation_codes set used_by = v_uid, used_at = now() where id = v_row.id;

  insert into public.subscriptions (user_id, premium_until)
  values (v_uid, now() + make_interval(days => v_row.duration_days))
  on conflict (user_id) do update
    set premium_until = greatest(public.subscriptions.premium_until, now()) + make_interval(days => v_row.duration_days),
        updated_at = now()
  returning premium_until into v_until;

  return json_build_object('status', 'ok', 'premium_until', v_until);
end;
$$;
revoke all on function public.redeem_activation_code(text) from public, anon;
grant execute on function public.redeem_activation_code(text) to authenticated;

-- ---------- fungsi admin ----------
create or replace function public.admin_generate_codes(p_count int, p_days int, p_note text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codes text[] := '{}';
  v_code text;
  v_hex text;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_count < 1 or p_count > 50 then raise exception 'BAD_COUNT'; end if;
  if p_days < 1 or p_days > 3650 then raise exception 'BAD_DAYS'; end if;

  while coalesce(array_length(v_codes, 1), 0) < p_count loop
    v_hex := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));
    v_code := substr(v_hex, 1, 4) || '-' || substr(v_hex, 5, 4) || '-' || substr(v_hex, 9, 4) || '-' || substr(v_hex, 13, 4);
    begin
      insert into public.activation_codes (code, duration_days, note, created_by)
      values (v_code, p_days, left(coalesce(trim(p_note), ''), 200), auth.uid());
      v_codes := v_codes || v_code;
    exception when unique_violation then
      null; -- ulangi dengan kode baru
    end;
  end loop;

  return to_json(v_codes);
end;
$$;

create or replace function public.admin_list_codes(p_limit int default 100)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return (
    select coalesce(json_agg(r order by r.created_at desc), '[]'::json)
    from (
      select c.id, c.code, c.duration_days, c.note, c.created_at, c.used_at, u.email as used_by_email
      from public.activation_codes c
      left join auth.users u on u.id = c.used_by
      order by c.created_at desc
      limit least(greatest(p_limit, 1), 500)
    ) r
  );
end;
$$;

create or replace function public.admin_delete_code(p_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  delete from public.activation_codes where id = p_id and used_at is null;
  return found;
end;
$$;

create or replace function public.admin_grant_premium(p_email text, p_days int)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_until timestamptz;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_days < 1 or p_days > 3650 then raise exception 'BAD_DAYS'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if v_uid is null then raise exception 'USER_NOT_FOUND'; end if;

  insert into public.subscriptions (user_id, premium_until)
  values (v_uid, now() + make_interval(days => p_days))
  on conflict (user_id) do update
    set premium_until = greatest(public.subscriptions.premium_until, now()) + make_interval(days => p_days),
        updated_at = now()
  returning premium_until into v_until;
  return v_until;
end;
$$;

create or replace function public.admin_revoke_premium(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if v_uid is null then raise exception 'USER_NOT_FOUND'; end if;
  delete from public.subscriptions where user_id = v_uid;
  return found;
end;
$$;

create or replace function public.admin_list_premium()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return (
    select coalesce(json_agg(r order by r.premium_until desc), '[]'::json)
    from (
      select s.user_id, u.email, p.nama, s.premium_until
      from public.subscriptions s
      left join auth.users u on u.id = s.user_id
      left join public.profiles p on p.id = s.user_id
      order by s.premium_until desc
      limit 200
    ) r
  );
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_generate_codes(int,int,text)', 'admin_list_codes(int)', 'admin_delete_code(bigint)',
    'admin_grant_premium(text,int)', 'admin_revoke_premium(text)', 'admin_list_premium()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Statistik admin ditambah premium dan kode
create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return json_build_object(
    'total_users', (select count(*) from public.profiles),
    'new_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'active_7d', (select count(distinct user_id) from public.daily_progress where updated_at >= now() - interval '7 days'),
    'db_mb', round(pg_database_size(current_database()) / 1048576.0, 1),
    'premium_active', (select count(*) from public.subscriptions where premium_until > now()),
    'codes_unused', (select count(*) from public.activation_codes where used_at is null)
  );
end;
$$;

-- ============================================================
-- 3. Tracker kustom (khusus premium; maksimal 20 per pengguna)
-- ============================================================
create table if not exists public.custom_trackers (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists custom_trackers_user_idx on public.custom_trackers (user_id);
alter table public.custom_trackers enable row level security;

drop policy if exists "custom_trackers: baca milik sendiri" on public.custom_trackers;
create policy "custom_trackers: baca milik sendiri" on public.custom_trackers
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "custom_trackers: tambah (premium)" on public.custom_trackers;
create policy "custom_trackers: tambah (premium)" on public.custom_trackers
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.is_premium()
    and (select count(*) from public.custom_trackers t where t.user_id = (select auth.uid())) < 20
  );

drop policy if exists "custom_trackers: ubah (premium)" on public.custom_trackers;
create policy "custom_trackers: ubah (premium)" on public.custom_trackers
  for update to authenticated
  using ((select auth.uid()) = user_id and public.is_premium())
  with check ((select auth.uid()) = user_id and public.is_premium());

drop policy if exists "custom_trackers: hapus milik sendiri" on public.custom_trackers;
create policy "custom_trackers: hapus milik sendiri" on public.custom_trackers
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ============================================================
-- 4. Konten tadabbur yang diedit admin (menimpa JSON bawaan per hari)
-- ============================================================
create table if not exists public.tadabbur_content (
  day_number int primary key check (day_number between 1 and 30),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.tadabbur_content enable row level security;

drop policy if exists "tadabbur_content: semua boleh baca" on public.tadabbur_content;
create policy "tadabbur_content: semua boleh baca" on public.tadabbur_content
  for select to anon, authenticated using (true);

drop policy if exists "tadabbur_content: admin tambah" on public.tadabbur_content;
create policy "tadabbur_content: admin tambah" on public.tadabbur_content
  for insert to authenticated with check (public.is_admin());

drop policy if exists "tadabbur_content: admin ubah" on public.tadabbur_content;
create policy "tadabbur_content: admin ubah" on public.tadabbur_content
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "tadabbur_content: admin hapus" on public.tadabbur_content;
create policy "tadabbur_content: admin hapus" on public.tadabbur_content
  for delete to authenticated using (public.is_admin());

-- ============================================================
-- 5. Storage audio (bucket publik; hanya admin yang boleh mengunggah)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tadabbur-audio', 'tadabbur-audio', true, 10485760,
  array['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "tadabbur-audio: admin unggah" on storage.objects;
create policy "tadabbur-audio: admin unggah" on storage.objects
  for insert to authenticated with check (bucket_id = 'tadabbur-audio' and public.is_admin());

drop policy if exists "tadabbur-audio: admin lihat" on storage.objects;
create policy "tadabbur-audio: admin lihat" on storage.objects
  for select to authenticated using (bucket_id = 'tadabbur-audio' and public.is_admin());

drop policy if exists "tadabbur-audio: admin ubah" on storage.objects;
create policy "tadabbur-audio: admin ubah" on storage.objects
  for update to authenticated using (bucket_id = 'tadabbur-audio' and public.is_admin());

drop policy if exists "tadabbur-audio: admin hapus" on storage.objects;
create policy "tadabbur-audio: admin hapus" on storage.objects
  for delete to authenticated using (bucket_id = 'tadabbur-audio' and public.is_admin());

-- ============================================================
-- 6. GRANT
-- ============================================================
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.custom_trackers to authenticated;
grant select on public.tadabbur_content to anon, authenticated;
grant insert, update, delete on public.tadabbur_content to authenticated;
grant usage, select on all sequences in schema public to authenticated;
