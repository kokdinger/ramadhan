import { loadCalendar } from './calendar';
import { hijriKey, todayISO, toHijri } from './hijri';
import { supabase } from './supabase';

/** Centang tugas "tadabbur" untuk hari ini di tracker. Mengembalikan pesan error atau null. */
export async function markTadabburDoneToday(userId: string): Promise<string | null> {
  try {
    const months = await loadCalendar();
    const h = toHijri(todayISO(), months);
    if (!h) return 'Tanggal hari ini belum ada di kalender Hijriah, jadi tidak bisa dicentang di tracker.';
    const { error } = await supabase.from('daily_progress').upsert(
      { user_id: userId, hijri_date: hijriKey(h), task_id: 'tadabbur', completed: true },
      { onConflict: 'user_id,hijri_date,task_id' },
    );
    return error ? 'Gagal mencentang di tracker. Coba lagi.' : null;
  } catch {
    return 'Gagal memuat kalender. Coba lagi.';
  }
}
