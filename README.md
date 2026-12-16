# Ramadan & Tadabbur 30 Hari

SPA React + Vite + TypeScript + Tailwind, backend Supabase (paket gratis). Konten tadabbur berupa JSON statis.

## 1. Setup Supabase
1. Buat proyek di https://supabase.com (paket Free).
2. Buka **SQL Editor > New query**, tempel isi `supabase/migrations/0001_init.sql`, klik **Run**.
2b. Jalankan juga `0002_grants.sql`, `0003_fase4.sql`, dan `0004_admin.sql`, dan `0005_premium_audio_konten.sql`, dan `0006_premium_gating.sql`, `0007_v2_grup.sql`, `0008_fix_premium_tracker.sql`, dan `0009_fix_tracker_recursion.sql` berurutan (0003 menambah kolom khatam, tabel admin, dan override kalender; 0008 menambah kolom `premium_url` dan izin tracker kustom; 0009 memperbaiki policy tracker yang rekursif). Jika proyek Anda sudah menjalankan `0001` versi lama dan muncul error "permission denied for table", jalankan `supabase/migrations/0002_grants.sql`.
3. Verifikasi di **Table Editor**: 5 tabel muncul dengan ikon RLS aktif. Di **Database > Triggers** ada `on_auth_user_created`.
4. **Authentication > Providers > Email**: aktif. Tentukan apakah *Confirm email* dinyalakan (disarankan aktif).
5. **Authentication > URL Configuration**: isi *Site URL* (mis. `http://localhost:5173`; ganti ke domain produksi saat rilis) dan tambahkan domain produksi di *Redirect URLs*.
6. Google OAuth (dipakai di Fase 2): buat OAuth Client ID (Web) di Google Cloud Console, redirect URI = `https://<project-ref>.supabase.co/auth/v1/callback`, lalu isi Client ID dan Secret di **Authentication > Providers > Google**.
7. Ambil **Project URL** dan **anon public key** di **Project Settings > API**.

## 2. Setup lokal
```bash
npm install
cp .env.example .env     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

## 3. Konten
- `public/content/tadabbur-30.json`: hari 1-3 lengkap, hari 4-30 placeholder (`"placeholder": true`).
- `public/content/hijri-calendar.json`: tabel awal bulan Hijriah. **Perbarui manual** setelah sidang isbat Kemenag (ubah `startGregorian`, `length`, `confirmed`).
- `public/audio/`: taruh file audio sesuai path di JSON. Audio ayat dibangkitkan otomatis (lihat di bawah), audio kosakata direkam manual.
- Teks Arab dan terjemahan harus diverifikasi terhadap mushaf Kemenag / ustaz sebelum rilis.

### Audio dan teks ayat dari API gratis
`npm run fetch:quran` (skrip `scripts/fetch-quran-audio.mjs`) mengambil data untuk setiap hari yang sudah punya `ayat.surah` + `ayat.ayat_number`:

| Data | Sumber | Lisensi/biaya |
|---|---|---|
| Teks Arab Uthmani, transliterasi latin, terjemahan Indonesia | `https://api.alquran.cloud` (edisi `quran-uthmani`, `en.transliteration`, `id.indonesian`) | gratis, tanpa API key |
| Audio per ayat, qari Mishary Alafasy 128 kbps | `https://everyayah.com/data/Alafasy_128kbps/SSSAAA.mp3` (cadangan: `cdn.islamic.network`) | gratis, tanpa API key |

Audio **disimpan lokal** di `public/audio/ayat/SSS-AAA.mp3` (3 digit nomor surah + 3 digit nomor ayat) lalu ikut ter-deploy ke Cloudflare Pages, sehingga tidak memakai kuota Supabase Storage (1 GB) dan tidak bergantung pada API saat runtime. Batas Cloudflare yang relevan: **25 MiB per file**, **20.000 file per deployment** — untuk 30 hari (maks. 2 audio/hari) sangat lega (±60 KB–1 MB per ayat).

Opsi perintah: `npm run fetch:quran -- --day 4` (satu hari), `--force` (unduh ulang), `--refresh-text` (timpa teks lama dengan versi API). Kolom `ayat.surah_number` ditulis otomatis dan bisa diisi manual bila nama surah tidak dikenali. Audio kosakata tidak tersedia di API (rekaman sendiri) — skrip melaporkan jumlah yang masih kosong.

## 4. Deploy
Build: `npm run build`, output `dist/`.
- **Vercel**: import repo, framework Vite; `vercel.json` sudah mengatur fallback SPA.
- **Cloudflare Workers/Pages (wrangler)**: build command `npm run build`, deploy command `npx wrangler deploy`; fallback SPA diatur `assets.not_found_handling: "single-page-application"` di `wrangler.jsonc`. **Jangan** tambahkan `public/_redirects` berisi `/* /index.html 200` — Cloudflare menolaknya dengan error `Invalid _redirects configuration: Infinite loop detected` (code 100324).
- **Netlify**: build command `npm run build`, publish dir `dist`, tambahkan `_redirects` berisi `/*  /index.html  200` (khusus Netlify, jangan di-commit untuk Cloudflare).
- Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di environment variables hosting.

### Troubleshooting

- **Halaman `/grup` menampilkan `Could not find the function public.my_groups ... in the schema cache`**: migrasi `0007_v2_grup.sql` belum dijalankan di proyek Supabase. Buka **SQL Editor**, tempel seluruh isi `supabase/migrations/0007_v2_grup.sql`, klik **Run**, lalu muat ulang halaman (file ini idempoten, aman dijalankan berulang).
  Cek cepat tanpa membuka dashboard: `POST https://<project-ref>.supabase.co/rest/v1/rpc/my_groups` dengan header `apikey: <anon key>` — bila balas `PGRST202`/`PGRST205`, tabel `groups`/`group_members` dan fungsinya memang belum ada.
- **Tracker kustom menolak ditambah padahal premium aktif** ("Database menolak penambahan tracker" / "Izin tabel tracker belum lengkap"): jalankan `supabase/migrations/0008_fix_premium_tracker.sql`. File itu menyamakan `is_premium()` (premium **atau** admin), mengulang `GRANT` tabel + sequence `custom_trackers`, dan membuat ulang policy RLS. Untuk akun admin, penyebab paling sering adalah `is_premium()` versi `0005` yang belum mengenal admin.
- **Kode `42P17` saat menambah tracker** ("infinite recursion detected in policy for relation custom_trackers"): policy INSERT versi `0008` memakai subquery `count(*)` ke tabel yang sama, sehingga policy memanggil dirinya sendiri. Jalankan `supabase/migrations/0009_fix_tracker_recursion.sql` — policy kini memakai fungsi `public.custom_tracker_count()` (SECURITY DEFINER) yang melewati RLS.

## Catatan paket gratis Supabase
Proyek Free otomatis di-pause setelah sekitar 1 minggu tanpa aktivitas; pastikan ada trafik atau ping berkala sebelum dan sesudah rilis.

## Auth (Fase 2)
- Email/password + Google OAuth lewat Supabase Auth. Sesi disimpan supabase-js; `AuthProvider` ada di `src/hooks/useAuth.tsx`.
- Route privat dibungkus `ProtectedRoute`; `/login` dan `/register` memakai `PublicOnlyRoute`.
- **Email konfirmasi:** layanan email bawaan Supabase hanya mengirim beberapa email per jam. Untuk pendaftaran massal, atur SMTP sendiri di **Authentication > SMTP Settings** (tersedia di paket gratis, mis. via Resend atau Brevo), atau matikan *Confirm email* (dengan risiko akun email palsu).
- Atur panjang sandi minimum 8 di **Authentication > Providers > Email**.
- **Uji kuota penuh:** di SQL Editor, ganti angka `10000` dengan `1` pada fungsi `handle_new_user` dan `registration_open`, coba daftar akun baru, lalu kembalikan ke `10000`.

## Tracker (Fase 3)
- `daily_progress.hijri_date` memakai kunci Hijriah (mis. `1448-09-01`), dihitung dari `public/content/hijri-calendar.json`. Bulan berurutan: awal bulan berikutnya harus sama dengan `startGregorian + length` bulan sebelumnya.
- Daftar tugas ada di `src/lib/tasks.ts` (Puasa dan Tarawih hanya tampil di bulan Ramadan).
- Streak dihitung di klien dari seluruh `daily_progress` lalu disimpan ke tabel `streaks`. Ambang hari aktif: `STREAK_MIN_RATIO` di `src/lib/streak.ts` (default 0,5).

## Khatam (Fase 4)
- Mushaf 604 halaman; juz mengikuti pembagian Madinah (juz 1 = hal. 1-21, juz 2 mulai hal. 22, dst., juz 30 mulai hal. 582). Logika ada di `src/lib/khatam.ts`.
- `khatam_log.halaman` = posisi halaman terakhir yang dibaca (bukan jumlah). Progres = halaman tertinggi sejak `profiles.khatam_mulai`.
- Target adaptif: jatah hari ini = ceil(sisa halaman sampai kemarin / sisa hari termasuk hari ini).

## Admin (`/admin`)
Menu admin: statistik, Kalender Hijriah, Konten Tadabbur (edit 30 hari lalu unduh JSON), Pengaturan Aplikasi (batas pengguna, buka/tutup pendaftaran, pengumuman). Daftar hal yang masih dikelola lewat kode ada di halaman yang sama. Uji kuota penuh cukup dengan menurunkan batas pengguna di Pengaturan Aplikasi.

## Mengubah tanggal Hijriah
Cara 1, lewat berkas (butuh deploy ulang): edit `public/content/hijri-calendar.json`.
Cara 2, lewat halaman admin `/admin/kalender` (tanpa deploy): jadikan akun Anda admin dengan SQL di bagian akhir `0003_fase4.sql`. Data di tabel `hijri_months` menimpa JSON.

## Tadabbur dan Jurnal (Fase 5)
- `/tadabbur?hari=N`: kartu harian (ayat Arab RTL + latin + terjemah, kosakata, struktur, audio, refleksi). Hari bawaan: saat Ramadan mengikuti tanggal Hijriah; di luar Ramadan adalah hari pertama yang belum direfleksikan.
- Ukuran huruf Arab (A- / A+) tersimpan di browser. Audio bisa diperlambat (1x, 0,75x, 0,5x).
- `/jurnal`: riwayat refleksi, bisa diubah (membuka hari terkait) atau dihapus.
- Setelah menyimpan refleksi, tersedia tombol untuk mencentang tugas Tadabbur hari ini di tracker.
- Audio: taruh file di `public/audio/` dan isi URL-nya lewat editor di `/admin/tadabbur`.

## Akun admin
Daftarkan akun biasa (atau buat di Supabase Dashboard > Authentication > Users > Add user), lalu jalankan `supabase/jadikan_admin.sql` dengan email akun itu. Setelah masuk, tautan "Admin" muncul di kanan atas, atau buka `/admin`.

## Premium, pengaturan pengguna, dan konten dari admin (Fase 6)
- **Pengaturan pengguna** (`/pengaturan`): ubah nama, buat atau ganti kata sandi (pengguna Google bisa membuat kata sandi agar masuk tanpa Google), tema, dan aktivasi premium. "Lupa kata sandi" ada di halaman masuk. Tambahkan `https://domain-anda/atur-sandi` ke Redirect URLs di Authentication > URL Configuration.
- **Premium**: dibeli lewat **tautan pembelian** yang diatur admin di `/admin/pengaturan` (kolom "Tautan pembelian langganan" → disimpan di `app_settings.premium_url`). Tautan itu tampil sebagai tombol "Langganan premium" di Pengaturan dan halaman fitur terkunci; kontak admin hanya dipakai untuk laporan kendala/error. Kode aktivasi tetap dibuat admin di `/admin/premium` dengan masa aktif pilihan; pengguna menukarnya di Pengaturan. Penukaran dibatasi 10 percobaan gagal per jam. Fitur premium saat ini: tracker kustom (maksimal 20). Penambahan tracker dicek di database, bukan hanya di tampilan.
- **Konten tadabbur dari admin**: `/admin/tadabbur` menyimpan perubahan ke tabel `tadabbur_content` (menimpa JSON bawaan per hari). Audio diunggah ke bucket Storage `tadabbur-audio` (publik, maks. 10 MB per file; paket gratis Supabase menyediakan 1 GB).
- **Dashboard** (`/dashboard`) merangkum ibadah hari ini, streak, khatam, dan tadabbur.
- Daftar uji alur: `docs/UJI-ALUR.md`.

## Pembagian akses
| Fitur | Gratis | Premium |
|---|---|---|
| Tracker ibadah bawaan, streak, kalender | ya | ya |
| Target khatam | tidak | ya |
| Tadabbur harian | tidak | ya |
| Jurnal refleksi | tidak | ya |
| Tracker kustom | tidak | ya |

Akun admin dianggap punya akses penuh. Saat premium berakhir, data tetap tersimpan dan hanya penambahan atau perubahan yang ditolak. Tampilan dikunci lewat `PremiumRoute`; penulisan dikunci di database oleh `0006_premium_gating.sql`.

## V2.0
**Ramadan Companion** (`/ramadan`, gratis)
- Jadwal imsak, subuh, terbit, dzuhur, ashar, maghrib, dan isya dihitung di perangkat (`src/lib/prayer.ts`), tanpa API dan tanpa mengirim lokasi ke server. Metode mengikuti pola Kemenag RI (Subuh -20°, Isya -18°, terbit/magrib pada -1°, Ashar Syafi'i, ihtiyat +2 menit, Dzuhur +3). Hasilnya diuji terhadap 70 titik jadwal resmi Kemenag Ramadan 1447 H (Jakarta, Surabaya, Makassar, Banda Aceh): selisih maksimal 1 menit dan Maghrib tidak pernah lebih awal dari Kemenag. Tetap tampilkan pesan agar pengguna merujuk jadwal resmi.
- Lokasi: pilih dari 74 kota (`public/content/kota.json`) atau "Gunakan lokasi saya"; disimpan di browser.
- Pengingat: (1) notifikasi di aplikasi lewat `public/sw.js`, hanya berbunyi saat aplikasi atau tab terbuka; (2) kalender `.ics` berisi acara dan alarm sahur dan berbuka selama Ramadan, yang tetap berbunyi saat aplikasi ditutup. Push server tidak dipakai karena paket gratis tanpa Edge Functions.
- Doa: `public/content/doa.json` (14 doa dengan rujukan). Tampil sesuai fase (sahur, berpuasa, berbuka, malam) dan satu doa pilihan per hari. Cocokkan teks dan rujukan dengan ustaz sebelum rilis.

**Grup tadarus** (`/grup`, premium): buat grup (maks. 3 per pengguna, 30 anggota, 5 grup diikuti), undang dengan kode atau tautan `/grup?kode=...`. Anggota melihat progres khatam, streak, aktivitas terakhir, dan jumlah refleksi anggota lain jika anggota itu membagikannya (bisa dimatikan per grup). Isi refleksi tidak pernah dibagikan. Semua akses lewat fungsi database; tabel grup tidak bisa dibaca langsung dari klien.

**Ekspor jurnal ke PDF** (`/jurnal/cetak`, premium): halaman cetak berisi ayat, kosakata, pertanyaan, dan refleksi, lalu "Simpan sebagai PDF" lewat dialog cetak browser. Cara ini dipilih agar teks Arab tampil benar dan berkasnya kecil.

Navigasi bawah kini: Beranda, Tracker, Khatam, Tadabbur, Lainnya (Ramadan Companion, Jurnal, Grup, Pengaturan, Admin).
