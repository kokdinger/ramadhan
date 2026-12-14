-- Pembagian akses: gratis = tracker bawaan. Premium = khatam, tadabbur (jurnal), tracker kustom.
-- Jalankan setelah 0005. Aman dijalankan berulang.
--
-- Aturan di database:
--   * BACA data milik sendiri: selalu boleh (data tidak hilang saat premium berakhir).
--   * TAMBAH / UBAH catatan khatam dan jurnal: hanya premium.
--   * HAPUS data milik sendiri: selalu boleh.
-- Akun admin dianggap punya akses penuh agar bisa menguji dan mengelola.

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

-- ---------- khatam_log ----------
drop policy if exists "khatam_log: milik sendiri" on public.khatam_log;
drop policy if exists "khatam_log: baca milik sendiri" on public.khatam_log;
drop policy if exists "khatam_log: tambah (premium)" on public.khatam_log;
drop policy if exists "khatam_log: ubah (premium)" on public.khatam_log;
drop policy if exists "khatam_log: hapus milik sendiri" on public.khatam_log;

create policy "khatam_log: baca milik sendiri" on public.khatam_log
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "khatam_log: tambah (premium)" on public.khatam_log
  for insert to authenticated
  with check ((select auth.uid()) = user_id and public.is_premium());

create policy "khatam_log: ubah (premium)" on public.khatam_log
  for update to authenticated
  using ((select auth.uid()) = user_id and public.is_premium())
  with check ((select auth.uid()) = user_id and public.is_premium());

create policy "khatam_log: hapus milik sendiri" on public.khatam_log
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- tadabbur_journal ----------
drop policy if exists "tadabbur_journal: milik sendiri" on public.tadabbur_journal;
drop policy if exists "tadabbur_journal: baca milik sendiri" on public.tadabbur_journal;
drop policy if exists "tadabbur_journal: tambah (premium)" on public.tadabbur_journal;
drop policy if exists "tadabbur_journal: ubah (premium)" on public.tadabbur_journal;
drop policy if exists "tadabbur_journal: hapus milik sendiri" on public.tadabbur_journal;

create policy "tadabbur_journal: baca milik sendiri" on public.tadabbur_journal
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "tadabbur_journal: tambah (premium)" on public.tadabbur_journal
  for insert to authenticated
  with check ((select auth.uid()) = user_id and public.is_premium());

create policy "tadabbur_journal: ubah (premium)" on public.tadabbur_journal
  for update to authenticated
  using ((select auth.uid()) = user_id and public.is_premium())
  with check ((select auth.uid()) = user_id and public.is_premium());

create policy "tadabbur_journal: hapus milik sendiri" on public.tadabbur_journal
  for delete to authenticated using ((select auth.uid()) = user_id);
