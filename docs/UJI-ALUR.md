# Daftar uji alur end-to-end

Jalankan berurutan di browser dengan proyek Supabase yang sudah memakai migrasi 0001 sampai 0005.
Gunakan dua akun: **admin** (A) dan **pengguna biasa** (B), sebaiknya di dua profil browser.

## 1. Akun dan kuota
- [ ] B daftar dengan email, konfirmasi email, lalu masuk. Nama tampil di header.
- [ ] B keluar, lalu masuk dengan Google (akun baru). Profil terbentuk di tabel `profiles`.
- [ ] Di Pengaturan, B (akun Google) membuat kata sandi, keluar, lalu masuk dengan email dan kata sandi tanpa Google.
- [ ] B memakai "Lupa kata sandi", membuka tautan di email, mengatur kata sandi baru, lalu masuk.
- [ ] A menurunkan batas pengguna di Pengaturan Aplikasi hingga di bawah jumlah pengguna. Pendaftaran baru ditolak dengan pesan kuota. Kembalikan batas.

## 2. Tracker, streak, kalender
- [ ] B mencentang 5 tugas hari ini: streak menjadi 1. Batalkan satu: streak kembali 0.
- [ ] B mengisi hari kemarin lewat kalender. Streak menjadi 2. Hari yang belum tiba terkunci.
- [ ] A mengubah awal Ramadan di Admin > Kalender Hijriah. Tracker B menampilkan tanggal baru setelah refresh.
- [ ] Matikan internet, centang tugas: centang dibatalkan dengan pesan error.

## 3. Khatam
- [ ] B mengatur target 30 hari, mulai hari ini. Catat "sampai halaman 10". Cincin dan grafik berubah.
- [ ] Catat halaman di bawah posisi terakhir: ditolak. Hapus catatan dari riwayat: posisi turun.
- [ ] Atur tanggal mulai beberapa hari ke belakang tanpa bacaan: kartu menyatakan tertinggal, jatah naik.

## 4. Tadabbur dan jurnal
- [ ] A membuka Admin > Konten Tadabbur, mengisi hari 4, mengunggah audio, menekan Publikasikan.
- [ ] B membuka hari 4 (tanpa deploy ulang): isi dan audio muncul, audio bisa diputar dan diperlambat.
- [ ] A menekan "Kembalikan ke bawaan" pada hari 4: kembali kosong untuk B.
- [ ] B menulis refleksi, menyimpan, memperbarui, lalu menghapusnya dari Jurnal.
- [ ] B menekan "Centang tugas Tadabbur" lalu memeriksa tracker.

## 5. Gratis dan premium
Gratis: hanya tracker ibadah bawaan. Premium: khatam, tadabbur, jurnal, tracker kustom.
- [ ] B (gratis) membuka `/khatam`, `/tadabbur`, `/jurnal`: masing-masing menampilkan halaman terkunci dengan kontak admin. Tab bawah bertanda kunci.
- [ ] Dashboard B (gratis) hanya menampilkan ibadah hari ini, streak, dan kartu ajakan premium.
- [ ] Tracker bawaan B berfungsi penuh. Bagian "Tracker saya" terkunci.
- [ ] Lewat API sebagai B gratis, menambah baris `khatam_log`, `tadabbur_journal`, atau `custom_trackers` ditolak (RLS).
- [ ] A membuat kode 30 hari (catatan: nama B), menyalin pesan untuk pembeli.
- [ ] B memasukkan kode di Pengaturan > Premium: seluruh fitur terbuka tanpa muat ulang manual. Kode yang sama dipakai lagi: "sudah dipakai".
- [ ] B memakai khatam, menulis refleksi, menambah tracker kustom dan mencentangnya. Streak dan cincin tidak berubah karena tracker kustom.
- [ ] 11 kode salah berturut-turut: percobaan ke-11 menampilkan batas percobaan.
- [ ] A mencabut premium B: halaman premium terkunci lagi, tetapi data khatam dan jurnal B tidak hilang (tampil kembali setelah diperpanjang).
- [ ] Akun admin (A) mengakses semua fitur tanpa kode.

## 6. Dashboard, tema, akses
- [ ] Dashboard menampilkan cincin ibadah, streak, ringkasan khatam, dan kartu tadabbur yang benar.
- [ ] Ganti tema Terang, Gelap, Ikuti perangkat di Pengaturan. Muat ulang: tidak ada kilatan tema yang salah.
- [ ] B membuka `/admin`: "Akses ditolak". B memanggil `admin_stats` lewat API: ditolak.
- [ ] Uji di layar ponsel (lebar sekitar 375 px) dan dengan pembaca layar pada form login serta tracker.
