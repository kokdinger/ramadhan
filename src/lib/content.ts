export interface TadabburDay {
  day: number;
  placeholder?: boolean;
  ayat: { arab: string; latin: string; terjemah: string; surah: string; ayat_number: number; surah_number?: number };
  kosakata: { kata: string; root: string; arti: string; audio_url: string };
  struktur: { judul: string; penjelasan: string };
  refleksi_prompt: string;
  audio_ayat_url: string;
}
