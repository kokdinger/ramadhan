-- Perbaikan: "tambah tracker ditolak walau premium aktif" + tautan pembelian premium.
-- Jalankan di Supabase SQL Editor setelah 0007. Aman dijalankan berulang.
--
-- Penyebab umum penolakan tracker kustom (pesan aplikasi: "Pastikan premium Anda masih aktif"):
--   1. is_premium() versi 0005 (tanpa klausa admin) masih terpakai, sehingga akun admin ditolak RLS.
--   2. GRANT tabel/sequence custom_trackers tidak lengkap (INSERT gagal karena id bigserial).
--   3. Policy INSERT/UPDATE custom_trackers hilang atau tertimpa.
-- File ini mengulang ketiganya secara idempoten.

-- ============================================================
-- 1. Tautan pembelian langganan (tampil di Pengaturan > Premium dan halaman terkunci)
-- ============================================================
alter table public.app_settings
  add column if not exists premium_url text not null default ''
  check (char_length(premium_url) <= 500);

-- ============================================================
-- 2. is_premium(): premium aktif ATAU admin (samakan dengan 0006)
-- ============================================================
create or replace function public.is_premium()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
      or exists (
        select 1 from public.subscriptions
        where user_id = (select auth.uid()) and premium_until > now()
      );
$$;
revoke all on function public.is_premium() from public, anon;
grant execute on function public.is_premium() to authenticated;

-- ============================================================
-- 3. Tabel + izin tracker kustom
-- ============================================================
create table if not exists public.custom_trackers (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists custom_trackers_user_idx on public.custom_trackers (user_id);
alter table public.custom_trackers enable row level security;

grant select, insert, update, delete on public.custom_trackers to authenticated;
grant usage, select on sequence public.custom_trackers_id_seq to authenticated;

-- ============================================================
-- 4. Policy tracker kustom (baca/hapus selalu boleh; tambah/ubah khusus premium)
-- ============================================================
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
-- 5. Segarkan schema cache PostgREST agar fungsi/kolom baru langsung terbaca
-- ============================================================
notify pgrst, 'reload schema';
