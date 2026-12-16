export function premiumActive(until: string | null, now: Date = new Date()): boolean {
  return until !== null && new Date(until).getTime() > now.getTime();
}

export function daysLeft(until: string | null, now: Date = new Date()): number {
  if (!premiumActive(until, now) || until === null) return 0;
  return Math.ceil((new Date(until).getTime() - now.getTime()) / 86_400_000);
}

/** Tautan kontak: URL http(s) apa adanya, atau nomor telepon -> WhatsApp. Selain itu null. */
export function contactHref(contact: string): string | null {
  const c = contact.trim();
  if (!c) return null;
  if (/^https?:\/\//i.test(c)) return c;
  const digits = c.replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d{8,15}$/.test(digits)) return null;
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

/** Tautan pembelian langganan: hanya http(s) yang valid, selain itu null. */
export function webHref(url: string | null | undefined): string | null {
  const u = (url ?? '').trim();
  if (!u) return null;
  return /^https?:\/\/[^\s]+$/i.test(u) ? u : null;
}

export function formatDateTimeID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export function formatDateID(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(iso));
}

export function buildActivationMessage(code: string, days: number): string {
  return [
    'Terima kasih sudah berlangganan Premium Ramadan & Tadabbur 30 Hari.',
    '',
    `Kode aktivasi: ${code}`,
    `Masa aktif: ${days} hari sejak kode ditukar.`,
    '',
    'Cara pakai: buka aplikasi, masuk ke Pengaturan > Premium, lalu masukkan kode di atas.',
  ].join('\n');
}
