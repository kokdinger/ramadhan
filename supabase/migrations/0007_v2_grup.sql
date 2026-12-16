-- V2.0: Grup tadarus (undang teman/keluarga dan lihat progres bersama).
-- Jalankan setelah 0006. Aman dijalankan berulang.
--
-- Semua akses lewat fungsi (security definer). Tabel dikunci penuh dari klien:
-- RLS aktif tanpa policy, dan tanpa GRANT ke anon/authenticated.
-- Membuat dan bergabung ke grup memerlukan premium (is_premium()).
-- Anggota hanya melihat progres anggota lain jika anggota itu mengizinkan (share_progress).

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 50),
  owner_id uuid not null references auth.users (id) on delete cascade,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  share_progress boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

create table if not exists public.group_join_attempts (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists group_join_attempts_idx on public.group_join_attempts (user_id, created_at);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_join_attempts enable row level security;

-- Kode undangan acak 10 karakter hex, format XXXXX-XXXXX
create or replace function public.new_invite_code()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  v_hex text;
  v_code text;
begin
  loop
    v_hex := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    v_code := substr(v_hex, 1, 5) || '-' || substr(v_hex, 6, 5);
    exit when not exists (select 1 from public.groups where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke all on function public.new_invite_code() from public, anon, authenticated;

create or replace function public.create_group(p_name text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
  v_code text;
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  if not public.is_premium() then return json_build_object('status', 'not_premium'); end if;
  if char_length(v_name) < 1 or char_length(v_name) > 50 then return json_build_object('status', 'bad_name'); end if;
  if (select count(*) from public.groups where owner_id = v_uid) >= 3 then
    return json_build_object('status', 'limit_owned');
  end if;
  if (select count(*) from public.group_members where user_id = v_uid) >= 5 then
    return json_build_object('status', 'limit_joined');
  end if;

  v_code := public.new_invite_code();
  insert into public.groups (name, owner_id, invite_code)
  values (v_name, v_uid, v_code)
  returning id into v_id;
  insert into public.group_members (group_id, user_id, role) values (v_id, v_uid, 'owner');

  return json_build_object('status', 'ok', 'id', v_id, 'name', v_name, 'invite_code', v_code);
end;
$$;

create or replace function public.join_group(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_norm text;
  v_g public.groups%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  if not public.is_premium() then return json_build_object('status', 'not_premium'); end if;

  delete from public.group_join_attempts where created_at < now() - interval '1 day';
  if (select count(*) from public.group_join_attempts
      where user_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    return json_build_object('status', 'rate_limited');
  end if;

  v_norm := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if char_length(v_norm) <> 10 then
    insert into public.group_join_attempts (user_id) values (v_uid);
    return json_build_object('status', 'invalid');
  end if;

  select * into v_g from public.groups where replace(invite_code, '-', '') = v_norm for update;
  if not found then
    insert into public.group_join_attempts (user_id) values (v_uid);
    return json_build_object('status', 'invalid');
  end if;

  if exists (select 1 from public.group_members where group_id = v_g.id and user_id = v_uid) then
    return json_build_object('status', 'already_member', 'id', v_g.id, 'name', v_g.name);
  end if;
  if (select count(*) from public.group_members where user_id = v_uid) >= 5 then
    return json_build_object('status', 'limit_joined');
  end if;
  if (select count(*) from public.group_members where group_id = v_g.id) >= 30 then
    return json_build_object('status', 'full');
  end if;

  insert into public.group_members (group_id, user_id) values (v_g.id, v_uid);
  return json_build_object('status', 'ok', 'id', v_g.id, 'name', v_g.name);
end;
$$;

create or replace function public.my_groups()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return '[]'::json; end if;
  return (
    select coalesce(json_agg(r order by r.created_at desc), '[]'::json)
    from (
      select g.id, g.name, m.role, g.created_at, m.share_progress,
             (select count(*) from public.group_members x where x.group_id = g.id)::int as member_count,
             case when m.role = 'owner' then g.invite_code end as invite_code
      from public.group_members m
      join public.groups g on g.id = m.group_id
      where m.user_id = v_uid
    ) r
  );
end;
$$;

-- Progres anggota. p_today = tanggal lokal klien (agar "hari ini" sesuai zona waktu pengguna).
create or replace function public.group_progress(p_group uuid, p_today date)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (
    select 1 from public.group_members where group_id = p_group and user_id = v_uid
  ) then
    raise exception 'FORBIDDEN';
  end if;

  return (
    select coalesce(json_agg(r order by r.is_me desc, r.joined_at), '[]'::json)
    from (
      select
        m.user_id,
        m.role,
        m.joined_at,
        m.share_progress,
        (m.user_id = v_uid) as is_me,
        coalesce(nullif(btrim(p.nama), ''), 'Anggota') as nama,
        case when m.share_progress or m.user_id = v_uid then s.current_streak end as current_streak,
        case when m.share_progress or m.user_id = v_uid then s.last_active_date end as last_active_date,
        case when m.share_progress or m.user_id = v_uid then pos.pos_now end as khatam_pos,
        case when m.share_progress or m.user_id = v_uid then greatest(pos.pos_now - pos.pos_before, 0) end as pages_today,
        case when m.share_progress or m.user_id = v_uid then p.target_khatam_hari end as target_days,
        case when m.share_progress or m.user_id = v_uid then p.khatam_mulai end as khatam_mulai,
        case when m.share_progress or m.user_id = v_uid then
          (select count(*) from public.tadabbur_journal j where j.user_id = m.user_id)::int
        end as reflections
      from public.group_members m
      join public.profiles p on p.id = m.user_id
      left join public.streaks s on s.user_id = m.user_id
      left join lateral (
        select
          coalesce(max(k.halaman) filter (where k.log_date <= p_today), 0) as pos_now,
          coalesce(max(k.halaman) filter (where k.log_date <= p_today - 1), 0) as pos_before
        from public.khatam_log k
        where k.user_id = m.user_id
          and p.khatam_mulai is not null
          and k.log_date >= p.khatam_mulai
      ) pos on true
      where m.group_id = p_group
    ) r
  );
end;
$$;

create or replace function public.leave_group(p_group uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  select role into v_role from public.group_members where group_id = p_group and user_id = v_uid;
  if v_role is null then return json_build_object('status', 'not_member'); end if;
  if v_role = 'owner' then return json_build_object('status', 'owner_cannot_leave'); end if;
  delete from public.group_members where group_id = p_group and user_id = v_uid;
  return json_build_object('status', 'ok');
end;
$$;

create or replace function public.remove_group_member(p_group uuid, p_user uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  if not exists (select 1 from public.group_members where group_id = p_group and user_id = v_uid and role = 'owner') then
    return json_build_object('status', 'not_owner');
  end if;
  if p_user = v_uid then return json_build_object('status', 'cannot_remove_self'); end if;
  delete from public.group_members where group_id = p_group and user_id = p_user;
  if not found then return json_build_object('status', 'not_member'); end if;
  return json_build_object('status', 'ok');
end;
$$;

create or replace function public.delete_group(p_group uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  delete from public.groups where id = p_group and owner_id = v_uid;
  if not found then return json_build_object('status', 'not_owner'); end if;
  return json_build_object('status', 'ok');
end;
$$;

create or replace function public.regenerate_invite(p_group uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  v_code := public.new_invite_code();
  update public.groups set invite_code = v_code where id = p_group and owner_id = v_uid;
  if not found then return json_build_object('status', 'not_owner'); end if;
  return json_build_object('status', 'ok', 'invite_code', v_code);
end;
$$;

create or replace function public.set_group_sharing(p_group uuid, p_share boolean)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return json_build_object('status', 'unauthenticated'); end if;
  update public.group_members set share_progress = coalesce(p_share, true)
  where group_id = p_group and user_id = v_uid;
  if not found then return json_build_object('status', 'not_member'); end if;
  return json_build_object('status', 'ok');
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'create_group(text)', 'join_group(text)', 'my_groups()', 'group_progress(uuid,date)',
    'leave_group(uuid)', 'remove_group_member(uuid,uuid)', 'delete_group(uuid)',
    'regenerate_invite(uuid)', 'set_group_sharing(uuid,boolean)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
