# Daftar uji alur end-to-end

Jalankan berurutan di browser dengan proyek Supabase yang sudah memakai migrasi 0001 sampai 0008.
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
- [ ] A mengisi "Tautan pembelian langganan" di `/admin/pengaturan` (mis. https://checkout.contoh.com/premium), lalu B membuka Pengaturan dan halaman `/khatam` yang terkunci: tombol "Langganan premium" membuka tautan itu di tab baru.
- [ ] A mengosongkan tautan pembelian: tombol berganti jadi keterangan bahwa tautan belum diatur, dan kontak admin hanya disebut untuk kendala.
- [ ] Akun admin (A) mengakses semua fitur tanpa kode.

## 6. Dashboard, tema, akses
- [ ] Dashboard menampilkan cincin ibadah, streak, ringkasan khatam, dan kartu tadabbur yang benar.
- [ ] Ganti tema Terang, Gelap, Ikuti perangkat di Pengaturan. Muat ulang: tidak ada kilatan tema yang salah.
- [ ] B membuka `/admin`: "Akses ditolak". B memanggil `admin_stats` lewat API: ditolak.
- [ ] Uji di layar ponsel (lebar sekitar 375 px) dan dengan pembaca layar pada form login serta tracker.

## 7. V2.0
Jalankan `0007_v2_grup.sql` lebih dulu. Gunakan tiga akun: admin atau premium (A), premium lain (B), gratis (C).

**Ramadan Companion**
- [ ] Buka `/ramadan` (akun gratis): pilih kota, hitung mundur tampil dan berdetak tiap detik.
- [ ] Bandingkan jadwal hari ini dengan jadwal resmi Kemenag atau adzan di masjid setempat. Selisih lebih dari 2 menit: catat kota dan tanggalnya.
- [ ] Ganti kota ke Makassar atau Jayapura: label zona waktu berubah (WITA atau WIT) dan jam ikut bergeser.
- [ ] "Gunakan lokasi saya" menampilkan kota terdekat. Tolak izin lokasi: muncul pesan, daftar kota tetap bisa dipakai.
- [ ] Aktifkan pengingat, beri izin notifikasi, set pengingat berbuka dalam beberapa menit dari sekarang (ubah jam perangkat atau tunggu): notifikasi muncul saat tab terbuka.
- [ ] Tolak izin notifikasi: muncul pesan dan tombol kalender tetap bisa dipakai.
- [ ] Unduh kalender `.ics`, impor ke aplikasi kalender di ponsel: ada acara sahur dan berbuka dengan alarm.
- [ ] Doa sesuai fase: sebelum imsak muncul niat dan hadis sahur; siang muncul doa berbuka; doa Lailatul Qadr hanya pada malam hari ke-20 Ramadan ke atas.
- [ ] Dashboard menampilkan kartu hitung mundur setelah kota dipilih.

**Grup tadarus**
- [ ] C (gratis) membuka `/grup`: terkunci. Memanggil `create_group` atau `join_group` lewat API: status `not_premium`.
- [ ] A membuat grup dan menyalin pesan undangan. B membuka tautan undangan (belum masuk: setelah login kembali ke tautan dengan kode terisi) lalu bergabung.
- [ ] A dan B mencatat bacaan khatam. Halaman grup menampilkan progres, tambahan hari ini, streak, dan ringkasan bersama pada kedua akun.
- [ ] B mematikan "Bagikan progres": A hanya melihat "tidak membagikan progresnya". Ringkasan bersama tidak menghitung B.
- [ ] Kode salah 11 kali berturut-turut: percobaan ke-11 ditolak (batas percobaan).
- [ ] A mengeluarkan B, A mengganti kode undangan (kode lama ditolak), B keluar sendiri, pemilik tidak bisa keluar, hapus grup menghapus untuk semua.
- [ ] Anggota biasa memanggil `remove_group_member` atau `regenerate_invite`: status `not_owner`. Pengguna non-anggota memanggil `group_progress`: ditolak.

**Ekspor PDF**
- [ ] Di Jurnal, "Ekspor ke PDF" membuka halaman cetak. Matikan dan nyalakan opsi isi: pratinjau berubah.
- [ ] Simpan sebagai PDF di Chrome desktop dan di ponsel: teks Arab tersambung dan terbaca benar, tidak terpotong di tengah entri, mode gelap tidak memengaruhi hasil.
