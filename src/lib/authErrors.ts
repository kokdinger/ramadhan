export const REGISTRATION_FULL_MESSAGE =
  'Mohon maaf, pendaftaran baru sedang ditutup atau kuota pengguna sudah penuh.';

const BY_CODE: Record<string, string> = {
  email_address_invalid: 'Alamat email ditolak. Periksa penulisannya (mis. gmail.com, bukan gmail.con) atau pakai email lain yang aktif.',
  validation_failed: 'Data yang dikirim tidak valid. Periksa email dan kata sandi.',
  weak_password: 'Kata sandi terlalu lemah atau mudah ditebak. Gunakan kombinasi yang lebih panjang.',
  signup_disabled: 'Pendaftaran sedang dinonaktifkan di server.',
  email_provider_disabled: 'Pendaftaran dengan email sedang dinonaktifkan di server.',
  user_already_exists: 'Email ini sudah terdaftar. Silakan masuk.',
  email_exists: 'Email ini sudah terdaftar. Silakan masuk.',
  invalid_credentials: 'Email atau kata sandi salah.',
  email_not_confirmed: 'Email belum dikonfirmasi. Cek kotak masuk Anda.',
  same_password: 'Kata sandi baru harus berbeda dari yang lama.',
  reauthentication_needed: 'Demi keamanan, keluar lalu masuk lagi sebelum mengganti kata sandi.',
  over_email_send_rate_limit: 'Terlalu banyak email terkirim. Coba lagi beberapa saat lagi.',
  over_request_rate_limit: 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.',
};

/**
 * Terjemahkan error Supabase Auth ke Bahasa Indonesia.
 * Jika tidak dikenali, penyebab aslinya ditampilkan agar bisa didiagnosis.
 */
export function translateAuthError(message: string, code?: string): string {
  if (code && BY_CODE[code]) return BY_CODE[code];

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
  if (m.includes('invalid') && m.includes('email')) {
    return 'Alamat email ditolak. Periksa penulisannya atau pakai email lain yang aktif.';
  }
  const detail = [code, message].filter(Boolean).join(': ');
  return `Terjadi kesalahan${detail ? ` (${detail})` : ''}. Silakan coba lagi.`;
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
