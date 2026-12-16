/**
 * Waktu salat dan imsak untuk Indonesia, dihitung offline (tanpa API).
 *
 * Metode mengikuti pola Kemenag RI: Subuh -20°, Isya -18°, terbit/magrib pada
 * ketinggian matahari -1°, Ashar mazhab Syafi'i (bayangan = 1x tinggi benda),
 * ihtiyat +2 menit (Zuhur +3), dibulatkan ke atas ke menit penuh; terbit -2 menit,
 * dibulatkan ke bawah; Imsak = Subuh - 10 menit.
 *
 * Posisi matahari memakai rumus Meeus versi NOAA. Hasil dibandingkan dengan jadwal
 * resmi Kemenag Ramadan 1447 H (Jakarta, Surabaya, Makassar, Banda Aceh) dan selisihnya
 * berada dalam ±1 menit. Tetap anggap sebagai perkiraan dan rujuk jadwal resmi setempat.
 */

export interface City {
  name: string;
  province: string;
  lat: number;
  lon: number;
  /** Zona waktu IANA: Asia/Jakarta (WIB), Asia/Makassar (WITA), Asia/Jayapura (WIT). */
  tz: string;
}

export interface DayTimes {
  imsak: Date;
  subuh: Date;
  terbit: Date;
  dzuhur: Date;
  ashar: Date;
  maghrib: Date;
  isya: Date;
}

export const FAJR_ALT = -20;
export const ISHA_ALT = -18;
export const SUN_ALT = -1;
const IHTIYAT_MIN = 2;
const IHTIYAT_DZUHUR_MIN = 3;
const IMSAK_BEFORE_SUBUH_MIN = 10;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const MIN_MS = 60_000;

function julianDay(y: number, m: number, d: number, hourUT: number): number {
  let yy = y;
  let mm = m;
  if (mm <= 2) {
    yy -= 1;
    mm += 12;
  }
  const A = Math.floor(yy / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) + d + B - 1524.5 + hourUT / 24;
}

/** Deklinasi matahari (derajat) dan persamaan waktu (menit). */
function sunPosition(jd: number): { decl: number; eqt: number } {
  const T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = rad(M);
  const C =
    Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * Mr) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(rad(omega));
  const decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lambda))));
  const y = Math.tan(rad(eps / 2)) ** 2;
  const L0r = rad(L0);
  const eqt =
    4 *
    deg(
      y * Math.sin(2 * L0r) -
        2 * e * Math.sin(Mr) +
        4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
        0.5 * y * y * Math.sin(4 * L0r) -
        1.25 * e * e * Math.sin(2 * Mr),
    );
  return { decl, eqt };
}

/** Sudut jam (derajat) saat matahari mencapai ketinggian alt. */
function hourAngle(alt: number, lat: number, decl: number): number {
  const c =
    (Math.sin(rad(alt)) - Math.sin(rad(lat)) * Math.sin(rad(decl))) /
    (Math.cos(rad(lat)) * Math.cos(rad(decl)));
  return deg(Math.acos(Math.max(-1, Math.min(1, c))));
}

interface RawMinutes {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

/** Menit sejak 00:00 UTC pada tanggal y-m-d (bisa negatif atau > 1440). */
function rawMinutes(y: number, m: number, d: number, lat: number, lon: number): RawMinutes {
  const at = (minUTC: number) => sunPosition(julianDay(y, m, d, minUTC / 60));
  const transit = (minUTC: number) => 720 - 4 * lon - at(minUTC).eqt;

  let noon = 720 - 4 * lon;
  for (let i = 0; i < 2; i++) noon = transit(noon);

  const event = (alt: number, sign: -1 | 1): number => {
    let t = noon;
    for (let i = 0; i < 3; i++) {
      const s = at(t);
      t = 720 - 4 * lon - s.eqt + sign * 4 * hourAngle(alt, lat, s.decl);
    }
    return t;
  };

  const decl = at(noon).decl;
  const asrAlt = deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - decl))))));

  return {
    fajr: event(FAJR_ALT, -1),
    sunrise: event(SUN_ALT, -1),
    dhuhr: noon,
    asr: event(asrAlt, 1),
    maghrib: event(SUN_ALT, 1),
    isha: event(ISHA_ALT, 1),
  };
}

const ceilMin = (v: number) => Math.ceil(v - 1e-9);

/**
 * @param isoDate tanggal sipil di kota tersebut, 'YYYY-MM-DD'
 */
export function prayerTimes(isoDate: string, lat: number, lon: number): DayTimes {
  const [ys, ms, ds] = isoDate.split('-');
  const y = Number(ys);
  const m = Number(ms);
  const d = Number(ds);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) {
    throw new Error(`Tanggal tidak valid: ${isoDate}`);
  }

  const raw = rawMinutes(y, m, d, lat, lon);
  const base = Date.UTC(y, m - 1, d);
  const at = (min: number) => new Date(base + min * MIN_MS);

  const subuh = ceilMin(raw.fajr + IHTIYAT_MIN);
  return {
    imsak: at(subuh - IMSAK_BEFORE_SUBUH_MIN),
    subuh: at(subuh),
    terbit: at(Math.floor(raw.sunrise - IHTIYAT_MIN + 1e-9)),
    dzuhur: at(ceilMin(raw.dhuhr + IHTIYAT_DZUHUR_MIN)),
    ashar: at(ceilMin(raw.asr + IHTIYAT_MIN)),
    maghrib: at(ceilMin(raw.maghrib + IHTIYAT_MIN)),
    isya: at(ceilMin(raw.isha + IHTIYAT_MIN)),
  };
}

/** Tanggal sipil 'YYYY-MM-DD' pada zona waktu tertentu. */
export function civilDate(now: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDaysIso(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 'HH:mm' pada zona waktu kota. */
export function formatClock(date: Date, tz: string): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .format(date)
    .replace('.', ':');
}

export function zoneLabel(tz: string): string {
  if (tz === 'Asia/Jakarta') return 'WIB';
  if (tz === 'Asia/Makassar') return 'WITA';
  if (tz === 'Asia/Jayapura') return 'WIT';
  return tz;
}

export type Phase = 'sahur' | 'imsak' | 'puasa' | 'malam';

export interface PhaseInfo {
  phase: Phase;
  /** Waktu tujuan hitung mundur. */
  target: Date;
  /** Contoh: "Imsak", "Subuh", "Berbuka", "Imsak besok". */
  targetLabel: string;
}

/**
 * Fase sekarang berdasarkan jadwal hari ini dan besok.
 *  - sebelum imsak: waktu sahur, menuju Imsak
 *  - imsak sampai subuh: sudah imsak, menuju Subuh
 *  - subuh sampai magrib: berpuasa, menuju berbuka
 *  - setelah magrib: malam, menuju Imsak besok
 */
export function phaseAt(now: Date, today: DayTimes, tomorrow: DayTimes): PhaseInfo {
  const t = now.getTime();
  if (t < today.imsak.getTime()) return { phase: 'sahur', target: today.imsak, targetLabel: 'Imsak' };
  if (t < today.subuh.getTime()) return { phase: 'imsak', target: today.subuh, targetLabel: 'Subuh' };
  if (t < today.maghrib.getTime()) return { phase: 'puasa', target: today.maghrib, targetLabel: 'Berbuka' };
  return { phase: 'malam', target: tomorrow.imsak, targetLabel: 'Imsak besok' };
}

/** Sisa waktu dalam jam, menit, detik (tidak negatif). */
export function splitCountdown(ms: number): { h: number; m: number; s: number } {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}
