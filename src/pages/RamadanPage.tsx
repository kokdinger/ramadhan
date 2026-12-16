import { useEffect, useState } from 'react';
import CityPicker from '../components/CityPicker';
import CountdownCard from '../components/CountdownCard';
import DoaCard from '../components/DoaCard';
import { useArabicFontSize } from '../hooks/useArabicFontSize';
import { useCompanion } from '../hooks/useCompanion';
import { useCity } from '../hooks/useCity';
import { useReminders } from '../hooks/useReminders';
import { loadCalendar } from '../lib/calendar';
import { doaForPhase, doaOfTheDay, loadDoa, type Doa } from '../lib/doa';
import { addDays, formatGregorianID, isoToDayNumber, toHijri, type HijriMonthEntry } from '../lib/hijri';
import { formatClock, zoneLabel, type City } from '../lib/prayer';
import { buildRamadanIcs } from '../lib/ramadanSchedule';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const h3 = 'mb-2 text-xs font-semibold uppercase tracking-wide opacity-60';
const select = 'min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-2 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100';
const OFFICIAL = 'https://bimasislam.kemenag.go.id/web/jadwalimsakiyah';

function CompanionBody({ city, onChangeCity }: { city: City; onChangeCity: () => void }) {
  const c = useCompanion(city);
  const reminders = useReminders(city);
  const font = useArabicFontSize();

  const [doa, setDoa] = useState<Doa[] | null>(null);
  const [months, setMonths] = useState<HijriMonthEntry[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadDoa()
      .then((d) => active && setDoa(d))
      .catch(() => active && setDoa([]));
    void loadCalendar()
      .then((m) => active && setMonths(m))
      .catch(() => active && setMonths([]));
    return () => {
      active = false;
    };
  }, []);

  const hijri = months ? toHijri(c.iso, months) : null;
  const ramadanDay = hijri && hijri.month === 9 ? hijri.day : null;
  const dayKey = ramadanDay ?? isoToDayNumber(c.iso);

  const nowDoa = doa ? doaForPhase(doa, c.info.phase, ramadanDay) : [];
  const pick = doa ? doaOfTheDay(doa, dayKey) : null;

  // Rentang Ramadan untuk kalender pengingat: sisa bulan berjalan, atau Ramadan berikutnya.
  const ramadan = months?.find((m) => m.month === 9 && addDays(m.startGregorian, m.length - 1) >= c.iso) ?? null;
  const icsStart = ramadan ? (c.iso > ramadan.startGregorian ? c.iso : ramadan.startGregorian) : null;
  const icsDays = ramadan && icsStart ? isoToDayNumber(addDays(ramadan.startGregorian, ramadan.length - 1)) - isoToDayNumber(icsStart) + 1 : 0;

  function downloadIcs() {
    if (!icsStart || icsDays < 1) return;
    const ics = buildRamadanIcs(city, icsStart, icsDays, reminders.settings);
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `pengingat-ramadan-${city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Kalender diunduh. Buka berkas itu agar acara dan alarmnya masuk ke aplikasi kalender di perangkat Anda.');
  }

  async function toggleReminders() {
    setNotice(null);
    if (reminders.settings.enabled && reminders.permission === 'granted') {
      reminders.disable();
      return;
    }
    const ok = await reminders.enable();
    if (!ok) setNotice('Izin notifikasi tidak diberikan. Aktifkan lewat pengaturan situs di browser, atau pakai kalender (.ics).');
  }

  const rows: { label: string; time: Date; strong?: boolean }[] = [
    { label: 'Imsak', time: c.today.imsak, strong: true },
    { label: 'Subuh', time: c.today.subuh },
    { label: 'Terbit', time: c.today.terbit },
    { label: 'Dzuhur', time: c.today.dzuhur },
    { label: 'Ashar', time: c.today.ashar },
    { label: 'Maghrib (berbuka)', time: c.today.maghrib, strong: true },
    { label: 'Isya', time: c.today.isya },
  ];
  const remindersOn = reminders.settings.enabled && reminders.permission === 'granted';

  return (
    <div className="space-y-4">
      <CountdownCard city={city} />

      <div className="flex items-center justify-between text-sm">
        <span className="opacity-70">
          {ramadanDay ? `Ramadan hari ke-${ramadanDay}` : hijri ? `${hijri.day} ${hijri.monthName} ${hijri.year} H` : formatGregorianID(c.iso)}
        </span>
        <button type="button" onClick={onChangeCity} className="min-h-[44px] px-2 font-semibold text-zamrud-700 underline dark:text-emas-400">
          Ganti lokasi
        </button>
      </div>

      <section className={card} aria-label="Jadwal hari ini">
        <h3 className={h3}>Jadwal hari ini ({zoneLabel(city.tz)})</h3>
        <dl className="divide-y divide-zinc-100 dark:divide-zamrud-800">
          {rows.map((r) => (
            <div key={r.label} className="flex min-h-[40px] items-center justify-between">
              <dt className={r.strong ? 'font-semibold' : ''}>{r.label}</dt>
              <dd className={`tabular-nums ${r.strong ? 'font-bold text-zamrud-700 dark:text-emas-400' : ''}`}>{formatClock(r.time, city.tz)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs opacity-60">
          Dihitung di perangkat dengan metode mirip Kemenag RI dan cocok dalam ±1 menit dengan jadwal resmi untuk kota-kota yang kami uji. Tetap utamakan jadwal resmi atau adzan di masjid terdekat, terutama untuk berbuka dan imsak.{' '}
          <a href={OFFICIAL} target="_blank" rel="noopener noreferrer" className="underline">Jadwal resmi Kemenag</a>
        </p>
      </section>

      <section className={card} aria-label="Pengingat">
        <h3 className={h3}>Pengingat sahur dan berbuka</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Sahur, menit sebelum imsak
            <select className={`${select} mt-1`} value={reminders.settings.sahurMinutes} onChange={(e) => reminders.update({ sahurMinutes: Number(e.target.value) })}>
              {[15, 30, 45, 60].map((m) => <option key={m} value={m}>{m} menit</option>)}
            </select>
          </label>
          <label className="text-sm">
            Berbuka, menit sebelum maghrib
            <select className={`${select} mt-1`} value={reminders.settings.iftarMinutes} onChange={(e) => reminders.update({ iftarMinutes: Number(e.target.value) })}>
              {[5, 10, 15, 30].map((m) => <option key={m} value={m}>{m} menit</option>)}
            </select>
          </label>
        </div>

        {reminders.permission === 'unsupported' ? (
          <p className="mt-3 text-sm opacity-70">Browser ini tidak mendukung notifikasi. Gunakan kalender (.ics) di bawah.</p>
        ) : (
          <button type="button" onClick={() => void toggleReminders()} className={`mt-3 min-h-[44px] w-full rounded-lg px-4 font-semibold ${remindersOn ? 'border border-zinc-300 dark:border-zamrud-700' : 'bg-zamrud-700 text-white hover:bg-zamrud-800'}`}>
            {remindersOn ? 'Matikan pengingat di aplikasi' : 'Aktifkan pengingat di aplikasi'}
          </button>
        )}
        <p className="mt-2 text-xs opacity-60">Pengingat di aplikasi hanya berbunyi selama aplikasi atau tab ini masih terbuka.</p>

        <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zamrud-800">
          <p className="mb-2 text-sm font-medium">Pengingat yang tetap berbunyi saat aplikasi ditutup</p>
          {ramadan && icsStart ? (
            <>
              <button type="button" onClick={downloadIcs} className="min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 font-semibold dark:border-zamrud-700">
                Unduh kalender ({icsDays} hari Ramadan)
              </button>
              {!ramadan.confirmed && (
                <p className="mt-2 text-xs text-emas-600 dark:text-emas-400">
                  Tanggal 1 Ramadan masih estimasi. Unduh ulang setelah sidang isbat jika tanggalnya berubah.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm opacity-70">Tanggal Ramadan belum tersedia di kalender.</p>
          )}
        </div>
        {notice && <p role="status" className="mt-3 rounded-lg bg-zamrud-50 p-3 text-sm dark:bg-zamrud-950">{notice}</p>}
      </section>

      <section className={card} aria-label="Doa">
        <div className="mb-2 flex items-center justify-between">
          <h3 className={`${h3} mb-0`}>Doa untuk saat ini</h3>
          <div className="flex gap-1">
            <button type="button" onClick={font.shrink} disabled={!font.canShrink} aria-label="Perkecil huruf Arab" className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 text-sm font-semibold disabled:opacity-40 dark:border-zamrud-700">A−</button>
            <button type="button" onClick={font.grow} disabled={!font.canGrow} aria-label="Perbesar huruf Arab" className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 text-sm font-semibold disabled:opacity-40 dark:border-zamrud-700">A+</button>
          </div>
        </div>
        {doa === null ? (
          <p className="text-sm opacity-60">Memuat doa…</p>
        ) : doa.length === 0 ? (
          <p className="text-sm opacity-70">Doa gagal dimuat.</p>
        ) : (
          <div className="space-y-3">
            {nowDoa.map((d) => <DoaCard key={d.id} doa={d} arabSize={font.size} />)}
            {pick && (
              <>
                <h3 className={`${h3} mt-4`}>Doa pilihan hari ini</h3>
                <DoaCard doa={pick} arabSize={font.size} />
              </>
            )}
            <details className="pt-2">
              <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-zamrud-700 dark:text-emas-400">Semua doa ({doa.length})</summary>
              <div className="mt-2 space-y-3">
                {doa.map((d) => <DoaCard key={d.id} doa={d} arabSize={font.size} />)}
              </div>
            </details>
          </div>
        )}
        <p className="mt-3 text-xs opacity-60">Teks dan rujukan sebaiknya dicocokkan dengan sumber yang Anda percaya atau ditanyakan kepada ustaz.</p>
      </section>
    </div>
  );
}

export default function RamadanPage() {
  const cs = useCity();
  const [changing, setChanging] = useState(false);

  return (
    <div className="space-y-4 px-4 pb-6 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Ramadan Companion</h2>
        <p className="text-sm opacity-70">Hitung mundur berbuka, pengingat sahur, dan doa harian.</p>
      </header>

      {!cs.city || changing ? (
        <section className={card} aria-label="Pilih lokasi">
          <h3 className={h3}>Pilih lokasi</h3>
          <p className="mb-3 text-sm opacity-70">Lokasi dipakai untuk menghitung jadwal. Disimpan hanya di perangkat ini dan tidak dikirim ke server.</p>
          <CityPicker
            current={cs.city}
            detecting={cs.detecting}
            error={cs.error}
            onPick={(c) => {
              cs.setCity(c);
              setChanging(false);
            }}
            onDetect={() => {
              cs.detect();
              setChanging(false);
            }}
          />
          {changing && cs.city && (
            <button type="button" onClick={() => setChanging(false)} className="mt-3 min-h-[44px] w-full text-sm font-semibold underline">Batal</button>
          )}
        </section>
      ) : (
        <CompanionBody city={cs.city} onChangeCity={() => setChanging(true)} />
      )}
    </div>
  );
}
