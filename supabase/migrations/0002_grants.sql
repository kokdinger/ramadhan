-- Beri role `authenticated` hak akses ke tabel aplikasi.
-- Tanpa ini, Data API menolak dengan "permission denied for table ...".
-- RLS tetap membatasi pengguna hanya ke baris miliknya sendiri.
-- Aman dijalankan berulang.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.daily_progress,
  public.khatam_log,
  public.tadabbur_journal,
  public.streaks
to authenticated;

-- Diperlukan untuk kolom bigserial (id) saat INSERT.
grant usage, select on all sequences in schema public to authenticated;
