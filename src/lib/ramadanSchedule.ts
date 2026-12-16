import { buildIcs, type IcsEvent } from './ics';
import { addDaysIso, formatClock, prayerTimes, type City } from './prayer';

export interface ReminderSettings {
  /** Menit sebelum Imsak. */
  sahurMinutes: number;
  /** Menit sebelum Maghrib. */
  iftarMinutes: number;
}

export const DEFAULT_REMINDERS: ReminderSettings = { sahurMinutes: 30, iftarMinutes: 10 };

/** Acara sahur dan berbuka untuk tiap tanggal Masehi dari startIso sebanyak days hari. */
export function scheduleEvents(city: City, startIso: string, days: number, r: ReminderSettings): IcsEvent[] {
  const events: IcsEvent[] = [];
  for (let i = 0; i < days; i++) {
    const iso = addDaysIso(startIso, i);
    const t = prayerTimes(iso, city.lat, city.lon);
    const imsak = formatClock(t.imsak, city.tz);
    const subuh = formatClock(t.subuh, city.tz);
    const maghrib = formatClock(t.maghrib, city.tz);
    events.push(
      {
        uid: `sahur-${iso}@ramadan-tadabbur`,
        start: t.imsak,
        end: t.subuh,
        summary: `Sahur: Imsak ${imsak}`,
        description: `Imsak ${imsak}, Subuh ${subuh} (${city.name}). Jadwal perkiraan, rujuk jadwal resmi setempat.`,
        alarmMinutesBefore: r.sahurMinutes,
      },
      {
        uid: `berbuka-${iso}@ramadan-tadabbur`,
        start: t.maghrib,
        end: new Date(t.maghrib.getTime() + 30 * 60_000),
        summary: `Berbuka puasa ${maghrib}`,
        description: `Waktu Maghrib ${maghrib} (${city.name}). Jadwal perkiraan, rujuk jadwal resmi setempat.`,
        alarmMinutesBefore: r.iftarMinutes,
      },
    );
  }
  return events;
}

export function buildRamadanIcs(city: City, startIso: string, days: number, r: ReminderSettings): string {
  return buildIcs(scheduleEvents(city, startIso, days, r), `Sahur dan Berbuka (${city.name})`);
}

export interface Reminder {
  kind: 'sahur' | 'iftar';
  at: Date;
  title: string;
  body: string;
}

/** Pengingat yang jatuh setelah `now` dalam 36 jam ke depan (untuk penjadwalan saat aplikasi terbuka). */
export function upcomingReminders(city: City, civilToday: string, now: Date, r: ReminderSettings): Reminder[] {
  const out: Reminder[] = [];
  for (const iso of [civilToday, addDaysIso(civilToday, 1)]) {
    const t = prayerTimes(iso, city.lat, city.lon);
    const sahurAt = new Date(t.imsak.getTime() - r.sahurMinutes * 60_000);
    const iftarAt = new Date(t.maghrib.getTime() - r.iftarMinutes * 60_000);
    out.push(
      { kind: 'sahur', at: sahurAt, title: 'Waktunya sahur', body: `Imsak pukul ${formatClock(t.imsak, city.tz)} (${r.sahurMinutes} menit lagi).` },
      { kind: 'iftar', at: iftarAt, title: 'Sebentar lagi berbuka', body: `Maghrib pukul ${formatClock(t.maghrib, city.tz)} (${r.iftarMinutes} menit lagi).` },
    );
  }
  const limit = now.getTime() + 36 * 3_600_000;
  return out.filter((x) => x.at.getTime() > now.getTime() && x.at.getTime() <= limit).sort((a, b) => a.at.getTime() - b.at.getTime());
}
