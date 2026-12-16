import { isoToDayNumber } from './hijri';
import { TOTAL_PAGES } from './khatam';
import type { GroupMemberProgress } from '../types/database';

export const MAX_GROUP_MEMBERS = 30;

const MESSAGES: Record<string, string> = {
  not_premium: 'Grup tadarus khusus pengguna premium.',
  bad_name: 'Nama grup harus 1 sampai 50 karakter.',
  limit_owned: 'Anda sudah membuat 3 grup, batas maksimal.',
  limit_joined: 'Anda sudah tergabung di 5 grup, batas maksimal.',
  invalid: 'Kode undangan tidak ditemukan. Periksa penulisannya.',
  full: `Grup ini sudah penuh (maksimal ${MAX_GROUP_MEMBERS} anggota).`,
  rate_limited: 'Terlalu banyak percobaan salah. Coba lagi dalam 1 jam.',
  already_member: 'Anda sudah menjadi anggota grup ini.',
  unauthenticated: 'Silakan masuk lagi.',
  not_owner: 'Hanya pemilik grup yang bisa melakukan ini.',
  owner_cannot_leave: 'Pemilik tidak bisa keluar dari grup. Hapus grup jika tidak dipakai lagi.',
  not_member: 'Anda bukan anggota grup ini.',
  cannot_remove_self: 'Anda tidak bisa mengeluarkan diri sendiri.',
};

export function groupMessage(status: string): string {
  return MESSAGES[status] ?? 'Terjadi kesalahan. Silakan coba lagi.';
}

/** Rapikan kode yang diketik atau ditempel: huruf besar, tanpa spasi, format XXXXX-XXXXX bila 10 karakter. */
export function normalizeInviteCode(input: string): string {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return raw.length === 10 ? `${raw.slice(0, 5)}-${raw.slice(5)}` : raw;
}

export function buildInviteMessage(groupName: string, code: string, origin: string): string {
  return [
    `Yuk gabung grup tadarus "${groupName}" di aplikasi Ramadan & Tadabbur 30 Hari.`,
    '',
    `Kode undangan: ${code}`,
    `Atau buka: ${origin}/grup?kode=${encodeURIComponent(code)}`,
    '',
    'Catatan: grup tadarus khusus pengguna premium.',
  ].join('\n');
}

export function khatamPercent(pos: number | null): number {
  if (pos === null) return 0;
  return Math.min(100, Math.max(0, Math.floor((pos / TOTAL_PAGES) * 100)));
}

/** Label keaktifan dari tanggal aktif terakhir (kebiasaan di tracker). */
export function activityLabel(lastActive: string | null, todayIso: string): string {
  if (!lastActive) return 'Belum ada aktivitas';
  const diff = isoToDayNumber(todayIso) - isoToDayNumber(lastActive);
  if (diff <= 0) return 'Aktif hari ini';
  if (diff === 1) return 'Aktif kemarin';
  return `${diff} hari lalu`;
}

export interface GroupSummary {
  members: number;
  sharing: number;
  readToday: number;
  pagesToday: number;
  avgPercent: number;
}

/** Ringkasan kebersamaan: hanya dari anggota yang membagikan progresnya. */
export function summarizeGroup(members: GroupMemberProgress[]): GroupSummary {
  const sharing = members.filter((m) => m.share_progress || m.is_me);
  const started = sharing.filter((m) => m.khatam_mulai !== null);
  const pages = sharing.reduce((n, m) => n + (m.pages_today ?? 0), 0);
  const avg =
    started.length === 0 ? 0 : Math.round(started.reduce((n, m) => n + khatamPercent(m.khatam_pos), 0) / started.length);
  return {
    members: members.length,
    sharing: sharing.length,
    readToday: sharing.filter((m) => (m.pages_today ?? 0) > 0).length,
    pagesToday: pages,
    avgPercent: avg,
  };
}
