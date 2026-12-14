import { supabase } from './supabase';

export const AUDIO_BUCKET = 'tadabbur-audio';
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXT = new Set(['mp3', 'm4a', 'aac', 'ogg', 'wav', 'webm']);

function extensionOf(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return ALLOWED_EXT.has(ext) ? ext : null;
}

/** Unggah audio ke Supabase Storage. Mengembalikan URL publik atau pesan error. */
export async function uploadTadabburAudio(
  file: File,
  kind: 'ayat' | 'kosakata',
  day: number,
): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  const ext = extensionOf(file.name);
  if (!ext || !file.type.startsWith('audio/')) {
    return { error: 'Format harus audio: mp3, m4a, aac, ogg, wav, atau webm.' };
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return { error: `Ukuran file maksimal ${MAX_AUDIO_BYTES / 1024 / 1024} MB.` };
  }

  const path = `${kind}/hari-${String(day).padStart(2, '0')}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(AUDIO_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
  if (error) return { error: `Gagal mengunggah: ${error.message}` };

  return { url: supabase.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl };
}
