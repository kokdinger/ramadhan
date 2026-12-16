import type { AppSettingsRow } from '../types/database';
import { supabase } from './supabase';

const BASE_COLUMNS = 'id,max_users,registration_enabled,announcement,admin_contact,premium_info,updated_at';

/**
 * null jika tabel belum ada (migrasi 0004 belum dijalankan) atau gagal dibaca.
 * Kolom `premium_url` baru ada setelah 0008; bila belum, pakai nilai kosong agar
 * bagian lain aplikasi (pengumuman, info premium) tetap tampil.
 */
export async function fetchAppSettings(): Promise<AppSettingsRow | null> {
  const full = await supabase
    .from('app_settings')
    .select(`${BASE_COLUMNS},premium_url`)
    .eq('id', 1)
    .maybeSingle();
  if (!full.error && full.data) return full.data;

  const legacy = await supabase.from('app_settings').select(BASE_COLUMNS).eq('id', 1).maybeSingle();
  if (legacy.error || !legacy.data) return null;
  return { ...legacy.data, premium_url: '' };
}
