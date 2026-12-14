import { useCallback, useEffect, useMemo, useState } from 'react';
import Spinner from '../components/Spinner';
import { loadCalendarDetailed, type CalendarLoad } from '../lib/calendar';
import {
  HIJRI_MONTH_NAMES,
  WEEKDAY_NAMES_ID,
  findGaps,
  mergeCalendars,
  monthKey,
  rechain,
  weekdayOf,
  type HijriMonthEntry,
} from '../lib/hijri';
import { supabase } from '../lib/supabase';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const input =
  'min-h-[44px] rounded-lg border border-zinc-300 bg-white px-2 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100';

function sameEntry(a: HijriMonthEntry, b: HijriMonthEntry): boolean {
  return a.startGregorian === b.startGregorian && a.length === b.length && a.confirmed === b.confirmed;
}

export default function AdminCalendarPage() {
  const [orig, setOrig] = useState<CalendarLoad | null>(null);
  const [draft, setDraft] = useState<HijriMonthEntry[]>([]);
  const [autoShift, setAutoShift] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [newYear, setNewYear] = useState('1448');
  const [newMonth, setNewMonth] = useState('9');
  const [newStart, setNewStart] = useState('');
  const [newLength, setNewLength] = useState<29 | 30>(30);

  const load = useCallback(async () => {
    const c = await loadCalendarDetailed(true);
    setOrig(c);
    setDraft(c.months);
  }, []);

  useEffect(() => {
    load().catch((e: unknown) =>
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Gagal memuat kalender.' }),
    );
  }, [load]);

  const origByKey = useMemo(() => new Map((orig?.months ?? []).map((m) => [monthKey(m), m])), [orig]);
  const changed = useMemo(
    () => draft.filter((d) => {
      const o = origByKey.get(monthKey(d));
      return !o || !sameEntry(o, d);
    }),
    [draft, origByKey],
  );
  const gaps = useMemo(() => findGaps(draft), [draft]);

  function editRow(idx: number, patch: Partial<HijriMonthEntry>, shift: boolean) {
    setMessage(null);
    setDraft((prev) => {
      const next = prev.map((m, i) => (i === idx ? { ...m, ...patch } : m));
      return shift ? rechain(next, idx) : next;
    });
  }

  function addMonth() {
    setMessage(null);
    const year = Number(newYear);
    const month = Number(newMonth);
    const name = HIJRI_MONTH_NAMES[month - 1];
    if (!Number.isInteger(year) || year < 1400 || year > 1600 || !name || !newStart) {
      setMessage({ type: 'error', text: 'Isi tahun (1400-1600), bulan, dan tanggal mulai dengan benar.' });
      return;
    }
    if (draft.some((d) => d.year === year && d.month === month)) {
      setMessage({ type: 'error', text: 'Bulan itu sudah ada di daftar. Ubah barisnya langsung.' });
      return;
    }
    setDraft((prev) =>
      mergeCalendars(prev, [{ year, month, name, startGregorian: newStart, length: newLength, confirmed: false }]),
    );
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    const rows = changed.map((m) => ({
      year: m.year,
      month: m.month,
      name: m.name,
      start_gregorian: m.startGregorian,
      length: m.length,
      confirmed: m.confirmed,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from('hijri_months').upsert(rows, { onConflict: 'year,month' });
    if (error) {
      setMessage({ type: 'error', text: `Gagal menyimpan: ${error.message}` });
    } else {
      await load();
      setMessage({ type: 'ok', text: `${rows.length} bulan tersimpan. Pengguna melihat perubahan saat membuka ulang aplikasi.` });
    }
    setBusy(false);
  }

  async function reset(m: HijriMonthEntry) {
    if (!window.confirm(`Kembalikan ${m.name} ${m.year} H ke nilai bawaan (JSON)? Jika tidak ada di JSON, bulan ini dihapus.`)) return;
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.from('hijri_months').delete().eq('year', m.year).eq('month', m.month);
    if (error) setMessage({ type: 'error', text: `Gagal mereset: ${error.message}` });
    else {
      await load();
      setMessage({ type: 'ok', text: 'Dikembalikan ke nilai bawaan.' });
    }
    setBusy(false);
  }

  if (!orig) return <Spinner label="Memuat kalender…" />;

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Admin: Kalender Hijriah</h2>
        <p className="text-sm opacity-70">
          Ubah tanggal Masehi untuk tanggal 1 tiap bulan sesuai hasil sidang isbat, lalu centang “dikonfirmasi”.
        </p>
      </header>

      {orig.dbUnavailable && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          Tabel hijri_months tidak terbaca. Jalankan migrasi 0003_fase4.sql dulu; perubahan belum bisa disimpan.
        </p>
      )}

      <label className="flex min-h-[44px] items-center gap-3 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-zamrud-600" checked={autoShift} onChange={(e) => setAutoShift(e.target.checked)} />
        Geser bulan-bulan berikutnya otomatis saat tanggal mulai atau panjang bulan diubah
      </label>

      {gaps.length > 0 && (
        <div role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-semibold">Ada bulan yang tidak menyambung:</p>
          <ul className="list-disc pl-5">
            {gaps.map((g) => (
              <li key={g.nextName}>
                {g.prevName} → {g.nextName}: {g.diffDays > 0 ? `celah ${g.diffDays} hari` : `tumpang tindih ${-g.diffDays} hari`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="space-y-3">
        {draft.map((m, idx) => {
          const o = origByKey.get(monthKey(m));
          const isChanged = !o || !sameEntry(o, m);
          const inDb = orig.dbKeys.has(monthKey(m));
          const wd = /^\d{4}-\d{2}-\d{2}$/.test(m.startGregorian) ? WEEKDAY_NAMES_ID[weekdayOf(m.startGregorian)] : '';
          return (
            <li key={monthKey(m)} className={`${card} ${isChanged ? 'ring-2 ring-emas-500' : ''}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-semibold">{m.name} {m.year} H</h3>
                <span className="text-xs opacity-60">{isChanged ? 'diubah' : inDb ? 'dari database' : 'bawaan JSON'}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">
                  1 {m.name} jatuh pada
                  <input
                    type="date"
                    className={`${input} mt-1 w-full`}
                    value={m.startGregorian}
                    onChange={(e) => e.target.value && editRow(idx, { startGregorian: e.target.value }, autoShift)}
                  />
                  <span className="text-xs opacity-60">{wd}</span>
                </label>
                <label className="text-sm">
                  Panjang bulan
                  <select
                    className={`${input} mt-1 w-full`}
                    value={m.length}
                    onChange={(e) => editRow(idx, { length: e.target.value === '30' ? 30 : 29 }, autoShift)}
                  >
                    <option value={29}>29 hari</option>
                    <option value={30}>30 hari</option>
                  </select>
                </label>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <label className="flex min-h-[44px] items-center gap-2 text-sm">
                  <input type="checkbox" className="h-5 w-5 accent-zamrud-600" checked={m.confirmed} onChange={(e) => editRow(idx, { confirmed: e.target.checked }, false)} />
                  Dikonfirmasi (isbat)
                </label>
                {inDb && (
                  <button type="button" disabled={busy} onClick={() => void reset(m)} className="min-h-[44px] px-2 text-sm text-red-600 dark:text-red-300">
                    Reset
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <details className={card}>
        <summary className="min-h-[44px] cursor-pointer font-semibold leading-[44px]">Tambah bulan</summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm">Tahun H
            <input className={`${input} mt-1 w-full`} type="number" value={newYear} onChange={(e) => setNewYear(e.target.value)} />
          </label>
          <label className="text-sm">Bulan
            <select className={`${input} mt-1 w-full`} value={newMonth} onChange={(e) => setNewMonth(e.target.value)}>
              {HIJRI_MONTH_NAMES.map((n, i) => (
                <option key={n} value={i + 1}>{i + 1}. {n}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">Tanggal 1 (Masehi)
            <input className={`${input} mt-1 w-full`} type="date" value={newStart} onChange={(e) => setNewStart(e.target.value)} />
          </label>
          <label className="text-sm">Panjang
            <select className={`${input} mt-1 w-full`} value={newLength} onChange={(e) => setNewLength(e.target.value === '30' ? 30 : 29)}>
              <option value={29}>29 hari</option>
              <option value={30}>30 hari</option>
            </select>
          </label>
        </div>
        <button type="button" onClick={addMonth} className="mt-3 min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 text-sm font-semibold dark:border-zamrud-700">
          Tambahkan ke daftar
        </button>
      </details>

      {message && (
        <p role={message.type === 'error' ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${message.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-zamrud-50 text-zamrud-800 dark:bg-zamrud-900 dark:text-zamrud-100'}`}>
          {message.text}
        </p>
      )}

      <div className="sticky bottom-[72px] bg-kertas/90 py-2 backdrop-blur dark:bg-zamrud-950/90">
        <button
          type="button"
          disabled={busy || changed.length === 0 || orig.dbUnavailable}
          onClick={() => void save()}
          className="min-h-[48px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-50"
        >
          {busy ? 'Menyimpan…' : changed.length === 0 ? 'Tidak ada perubahan' : `Simpan ${changed.length} perubahan`}
        </button>
      </div>
    </div>
  );
}
