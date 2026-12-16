-- Perbaikan error 42P17: "infinite recursion detected in policy for relation custom_trackers".
-- Jalankan setelah 0008. Aman dijalankan berulang.
--
-- Penyebab: policy INSERT/UPDATE 0008 menghitung jumlah tracker dengan subquery
--   (select count(*) from public.custom_trackers ...)
-- di dalam WITH CHECK pada tabel yang sama. PostgreSQL mengevaluasi policy itu lagi
-- untuk subquery tersebut -> rekursi tak berujung (SQLSTATE 42P17).
-- Solusi: hitung lewat fungsi SECURITY DEFINER (melewati RLS) di luar policy.

create or replace function public.custom_tracker_count()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.custom_trackers
  where user_id = (select auth.uid());
$$;
revoke all on function public.custom_tracker_count() from public, anon;
grant execute on function public.custom_tracker_count() to authenticated;

-- Policy INSERT: syarat premium + batas 20, tanpa subquery ke tabel yang sama.
drop policy if exists "custom_trackers: tambah (premium)" on public.custom_trackers;
create policy "custom_trackers: tambah (premium)" on public.custom_trackers
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.is_premium()
    and public.custom_tracker_count() < 20
  );

-- Policy UPDATE tidak memakai subquery, tetapi diulang agar seragam dengan 0008.
drop policy if exists "custom_trackers: ubah (premium)" on public.custom_trackers;
create policy "custom_trackers: ubah (premium)" on public.custom_trackers
  for update to authenticated
  using ((select auth.uid()) = user_id and public.is_premium())
  with check ((select auth.uid()) = user_id and public.is_premium());

notify pgrst, 'reload schema';
