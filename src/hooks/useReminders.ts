import { useCallback, useEffect, useState } from 'react';
import { notificationsSupported, registerServiceWorker, showNotification } from '../lib/notify';
import { civilDate, type City } from '../lib/prayer';
import { DEFAULT_REMINDERS, upcomingReminders, type ReminderSettings } from '../lib/ramadanSchedule';

const KEY = 'ramadan-pengingat';

export interface StoredReminders extends ReminderSettings {
  enabled: boolean;
}

function read(): StoredReminders {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<StoredReminders>;
      return {
        enabled: v.enabled === true,
        sahurMinutes: typeof v.sahurMinutes === 'number' ? v.sahurMinutes : DEFAULT_REMINDERS.sahurMinutes,
        iftarMinutes: typeof v.iftarMinutes === 'number' ? v.iftarMinutes : DEFAULT_REMINDERS.iftarMinutes,
      };
    }
  } catch {
    /* pakai bawaan */
  }
  return { enabled: false, ...DEFAULT_REMINDERS };
}

/**
 * Pengingat dalam aplikasi: hanya berbunyi selama tab atau aplikasi masih terbuka.
 * Untuk pengingat yang tetap berbunyi saat ditutup, pengguna mengunduh kalender (.ics).
 */
export function useReminders(city: City | null) {
  const [settings, setSettings] = useState<StoredReminders>(read);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
    notificationsSupported() ? Notification.permission : 'unsupported',
  );

  const update = useCallback((patch: Partial<StoredReminders>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* abaikan */
      }
      return next;
    });
  }, []);

  /** Aktifkan: minta izin notifikasi dulu. Mengembalikan false jika ditolak. */
  const enable = useCallback(async (): Promise<boolean> => {
    if (!notificationsSupported()) return false;
    await registerServiceWorker();
    const result = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    setPermission(result);
    if (result !== 'granted') return false;
    update({ enabled: true });
    return true;
  }, [update]);

  const disable = useCallback(() => update({ enabled: false }), [update]);

  const { enabled, sahurMinutes, iftarMinutes } = settings;
  useEffect(() => {
    if (!enabled || !city || permission !== 'granted') return;
    let timers: number[] = [];
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const plan = () => {
      clear();
      const now = new Date();
      const list = upcomingReminders(city, civilDate(now, city.tz), now, { sahurMinutes, iftarMinutes });
      for (const r of list) {
        const delay = r.at.getTime() - now.getTime();
        if (delay > 0 && delay < 2_000_000_000) {
          timers.push(window.setTimeout(() => void showNotification(r.title, r.body, `${r.kind}-${r.at.toISOString()}`), delay));
        }
      }
    };
    plan();
    const onVisible = () => {
      if (document.visibilityState === 'visible') plan();
    };
    document.addEventListener('visibilitychange', onVisible);
    const iv = window.setInterval(plan, 6 * 3_600_000);
    return () => {
      clear();
      window.clearInterval(iv);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, city, permission, sahurMinutes, iftarMinutes]);

  return { settings, permission, enable, disable, update };
}
