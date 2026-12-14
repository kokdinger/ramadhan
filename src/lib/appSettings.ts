import type { AppSettingsRow } from '../types/database';
import { supabase } from './supabase';

/** null jika tabel belum ada (migrasi 0004 belum dijalankan) atau gagal dibaca. */
export async function fetchAppSettings(): Promise<AppSettingsRow | null> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('id,max_users,registration_enabled,announcement,admin_contact,premium_info,updated_at')
    .eq('id', 1)
    .maybeSingle();
  if (error) return null;
  return data;
}
