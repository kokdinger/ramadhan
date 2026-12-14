import type { TadabburDay } from './content';

export const TOTAL_DAYS = 30;

export function curriculumTheme(day: number): string {
  if (day <= 10) return 'Hari 1-10: kosakata dasar salat dan tauhid';
  if (day <= 20) return 'Hari 11-20: akhlak (sabar, syukur)';
  return 'Hari 21-30: kosakata Ramadan (puasa, Al-Qur\u2019an, Lailatul Qadr)';
}

export function emptyDay(day: number): TadabburDay {
  return {
    day,
    placeholder: true,
    ayat: { arab: '', latin: '', terjemah: '', surah: '', ayat_number: 0 },
    kosakata: { kata: '', root: '', arti: '', audio_url: '' },
    struktur: { judul: '', penjelasan: '' },
    refleksi_prompt: '',
    audio_ayat_url: '',
  };
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const obj = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : {};

export function parseDay(day: number, raw: unknown): TadabburDay {
  const r = obj(raw);
  const a = obj(r.ayat);
  const k = obj(r.kosakata);
  const s = obj(r.struktur);
  const n = Number(a.ayat_number);
  return {
    day,
    ...(r.placeholder === true ? { placeholder: true } : {}),
    ayat: {
      arab: str(a.arab),
      latin: str(a.latin),
      terjemah: str(a.terjemah),
      surah: str(a.surah),
      ayat_number: Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0,
    },
    kosakata: { kata: str(k.kata), root: str(k.root), arti: str(k.arti), audio_url: str(k.audio_url) },
    struktur: { judul: str(s.judul), penjelasan: str(s.penjelasan) },
    refleksi_prompt: str(r.refleksi_prompt),
    audio_ayat_url: str(r.audio_ayat_url),
  };
}

/** Jadikan data apa pun menjadi tepat 30 entri berurutan (hari yang hilang diisi kosong). */
export function normalizeDays(raw: unknown): TadabburDay[] {
  const arr: unknown[] = Array.isArray(raw) ? raw : [];
  return Array.from({ length: TOTAL_DAYS }, (_, i) => {
    const found = arr.find((x) => obj(x).day === i + 1);
    return parseDay(i + 1, found);
  });
}

/** Daftar isian wajib yang masih kosong (audio dianggap opsional). */
export function missingFields(d: TadabburDay): string[] {
  const out: string[] = [];
  if (!d.ayat.arab.trim()) out.push('Teks Arab');
  if (!d.ayat.latin.trim()) out.push('Latin');
  if (!d.ayat.terjemah.trim()) out.push('Terjemah');
  if (!d.ayat.surah.trim()) out.push('Nama surah');
  if (d.ayat.ayat_number < 1) out.push('Nomor ayat');
  if (!d.kosakata.kata.trim()) out.push('Kosakata');
  if (!d.kosakata.root.trim()) out.push('Akar kata');
  if (!d.kosakata.arti.trim()) out.push('Arti kosakata');
  if (!d.struktur.judul.trim()) out.push('Judul struktur');
  if (!d.struktur.penjelasan.trim()) out.push('Penjelasan struktur');
  if (!d.refleksi_prompt.trim()) out.push('Pertanyaan refleksi');
  return out;
}

export const REQUIRED_FIELD_COUNT = 11;

export function isDayComplete(d: TadabburDay): boolean {
  return missingFields(d).length === 0;
}

export function dayCompleteness(d: TadabburDay): 'lengkap' | 'sebagian' | 'kosong' {
  const missing = missingFields(d).length;
  if (missing === 0) return 'lengkap';
  return missing === REQUIRED_FIELD_COUNT ? 'kosong' : 'sebagian';
}

/** Siapkan untuk diunduh: urut hari, flag placeholder otomatis. */
export function finalizeForExport(days: TadabburDay[]): TadabburDay[] {
  return [...days]
    .sort((a, b) => a.day - b.day)
    .map((d) => {
      const { placeholder: _drop, ...rest } = d;
      void _drop;
      return isDayComplete(d) ? rest : { ...rest, placeholder: true };
    });
}

/** Timpa hari-hari bawaan (JSON) dengan baris dari database, per hari. */
export function mergeTadabbur(
  base: TadabburDay[],
  overrides: { day_number: number; data: unknown }[],
): TadabburDay[] {
  const map = new Map(overrides.map((o) => [o.day_number, o.data]));
  return base.map((d) => (map.has(d.day) ? parseDay(d.day, map.get(d.day)) : d));
}
