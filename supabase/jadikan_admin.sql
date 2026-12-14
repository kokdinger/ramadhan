-- Jadikan sebuah akun sebagai admin. Jalankan di Supabase SQL Editor.
-- Ganti email di bawah dengan email akun yang SUDAH terdaftar.
insert into public.admins (user_id)
select id from auth.users where email = 'EMAIL_ANDA@contoh.com'
on conflict do nothing;

-- Cek hasilnya (harus muncul 1 baris dengan email Anda):
select u.email from public.admins a join auth.users u on u.id = a.user_id;

-- Untuk mencabut hak admin:
-- delete from public.admins where user_id = (select id from auth.users where email = 'EMAIL_ANDA@contoh.com');
