export const REGISTRATION_FULL_MESSAGE =
  'Mohon maaf, pendaftaran baru sedang ditutup atau kuota pengguna sudah penuh.';

/** Terjemahkan pesan error Supabase Auth ke Bahasa Indonesia. */
export function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email atau kata sandi salah.';
  if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk Anda.';
  if (m.includes('already registered') || m.includes('already been registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk.';
  }
  if (m.includes('password should be at least')) return 'Kata sandi terlalu pendek.';
  if (m.includes('different from the old password') || m.includes('same_password')) {
    return 'Kata sandi baru harus berbeda dari yang lama.';
  }
  if (m.includes('weak') || m.includes('easy to guess') || m.includes('pwned')) {
    return 'Kata sandi terlalu lemah atau mudah ditebak. Gunakan kombinasi yang lebih panjang.';
  }
  if (m.includes('reauthentication') || m.includes('nonce')) {
    return 'Demi keamanan, keluar lalu masuk lagi sebelum mengganti kata sandi.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.';
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.';
  }
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

/** Trigger database yang menolak signup muncul sebagai pesan generik ini. */
export function isDatabaseSignupError(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes('database error saving new user') || m.includes('registration_full');
}

function readOAuthErrorFromUrl(): string | null {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return query.get('error_description') ?? hash.get('error_description');
}

// Dibaca sekali saat modul dimuat, sebelum router mengubah URL.
let initialOAuthError: string | null = readOAuthErrorFromUrl();

/** Mengambil error OAuth dari redirect (sekali pakai). */
export function consumeOAuthError(): string | null {
  const value = initialOAuthError;
  initialOAuthError = null;
  return value;
}
