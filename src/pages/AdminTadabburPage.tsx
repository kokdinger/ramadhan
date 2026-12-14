import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import AudioPlayer from '../components/AudioPlayer';
import Spinner from '../components/Spinner';
import type { TadabburDay } from '../lib/content';
import { uploadTadabburAudio } from '../lib/audioUpload';
import { supabase } from '../lib/supabase';
import {
  TOTAL_DAYS,
  curriculumTheme,
  dayCompleteness,
  finalizeForExport,
  isDayComplete,
  missingFields,
  normalizeDays,
} from '../lib/tadabburContent';
import { clearTadabburCache, fetchTadabburDetailed } from '../lib/tadabburLoad';

const DRAFT_KEY = 'tadabbur-admin-draft-v2';
const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const inputCls =
  'min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100';
const btn = 'min-h-[44px] rounded-lg border border-zinc-300 px-3 text-sm font-semibold disabled:opacity-40 dark:border-zamrud-700';

function readDraft(): TadabburDay[] | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? normalizeDays(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeDraft(days: TadabburDay[]) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(days));
  } catch {
    /* abaikan */
  }
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  rtl?: boolean;
  multiline?: boolean;
  type?: 'text' | 'number';
}

function Field({ id, label, value, onChange, rtl, multiline, type = 'text' }: FieldProps) {
  const cls = `${inputCls} mt-1 ${rtl ? 'font-arab text-xl' : ''} ${multiline ? 'min-h-[88px] py-2' : ''}`;
  const common = { id, value, className: cls, dir: rtl ? ('rtl' as const) : undefined, lang: rtl ? 'ar' : undefined };
  return (
    <div className="mb-3">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {multiline ? (
        <textarea {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} inputMode={type === 'number' ? 'numeric' : undefined} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

interface AudioFieldProps {
  id: string;
  label: string;
  value: string;
  kind: 'ayat' | 'kosakata';
  day: number;
  onChange: (url: string) => void;
}

function AudioField({ id, label, value, kind, day, onChange }: AudioFieldProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    const res = await uploadTadabburAudio(file, kind, day);
    setBusy(false);
    if (res.url !== undefined) onChange(res.url);
    else setError(res.error);
  }

  return (
    <div className="mb-3">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input id={id} className={`${inputCls} mt-1`} value={value} placeholder="Tempel URL atau unggah file" onChange={(e) => onChange(e.target.value.trim())} />
      <div className="mt-2 flex items-center gap-2">
        <label className={`${btn} flex cursor-pointer items-center ${busy ? 'opacity-50' : ''}`}>
          {busy ? 'Mengunggah…' : 'Unggah audio'}
          <input type="file" accept="audio/*" disabled={busy} className="sr-only" onChange={(e) => void pick(e)} />
        </label>
        {value && (
          <button type="button" className={btn} onClick={() => onChange('')}>Kosongkan</button>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-300">{error}</p>}
      {value && (
        <div className="mt-2">
          <AudioPlayer src={value} label={`pratinjau ${kind}`} />
        </div>
      )}
    </div>
  );
}

export default function AdminTadabburPage() {
  const [days, setDays] = useState<TadabburDay[] | null>(null);
  const [live, setLive] = useState<TadabburDay[]>([]);
  const [base, setBase] = useState<TadabburDay[]>([]);
  const [overridden, setOverridden] = useState<Set<number>>(new Set());
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [usingDraft, setUsingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(1);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchTadabburDetailed(true)
      .then((res) => {
        if (!active) return;
        setLive(res.days);
        setBase(res.base);
        setOverridden(res.overridden);
        setDbUnavailable(res.dbUnavailable);
        const draft = readDraft();
        if (draft && JSON.stringify(finalizeForExport(draft)) !== JSON.stringify(finalizeForExport(res.days))) {
          setDays(draft);
          setUsingDraft(true);
        } else {
          setDays(res.days);
        }
      })
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : 'Gagal memuat.'));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (days) writeDraft(days);
  }, [days]);

  const completeCount = useMemo(() => (days ?? []).filter(isDayComplete).length, [days]);

  /** Hari yang berbeda dari versi yang sedang tayang. */
  const changed = useMemo(() => {
    if (!days) return [];
    const a = finalizeForExport(days);
    const b = finalizeForExport(live);
    return a.filter((d, i) => JSON.stringify(d) !== JSON.stringify(b[i]));
  }, [days, live]);

  if (error) return <p role="alert" className="px-4 py-8 text-sm">Gagal memuat konten: {error}</p>;
  if (!days) return <Spinner label="Memuat konten tadabbur…" />;

  const cur = days[selected - 1];
  if (!cur) return null;
  const missing = missingFields(cur);

  function edit(mut: (d: TadabburDay) => TadabburDay) {
    setNotice(null);
    setDays((prev) => (prev ? prev.map((d) => (d.day === selected ? mut(d) : d)) : prev));
  }

  async function publish() {
    if (changed.length === 0) return;
    setBusy(true);
    setNotice(null);
    const rows = changed.map((d) => ({ day_number: d.day, data: d, updated_at: new Date().toISOString() }));
    const { error: err } = await supabase.from('tadabbur_content').upsert(rows, { onConflict: 'day_number' });
    setBusy(false);
    if (err) {
      setNotice({ type: 'error', text: `Gagal menyimpan: ${err.message}` });
      return;
    }
    clearTadabburCache();
    const published = normalizeDays(finalizeForExport(days ?? []));
    setLive(published);
    setDays(published);
    setOverridden((prev) => new Set([...prev, ...changed.map((d) => d.day)]));
    setUsingDraft(false);
    setNotice({ type: 'ok', text: `${changed.length} hari dipublikasikan. Pengguna melihat perubahan saat membuka ulang aplikasi.` });
  }

  async function resetDay() {
    if (!window.confirm(`Kembalikan hari ke-${selected} ke isi bawaan (berkas JSON)? Perubahan admin untuk hari ini dihapus.`)) return;
    setBusy(true);
    const { error: err } = await supabase.from('tadabbur_content').delete().eq('day_number', selected);
    setBusy(false);
    if (err) {
      setNotice({ type: 'error', text: `Gagal mereset: ${err.message}` });
      return;
    }
    clearTadabburCache();
    const baseDay = base[selected - 1];
    if (baseDay) {
      setDays((prev) => (prev ? prev.map((d) => (d.day === selected ? baseDay : d)) : prev));
      setLive((prev) => prev.map((d) => (d.day === selected ? baseDay : d)));
    }
    setOverridden((prev) => {
      const next = new Set(prev);
      next.delete(selected);
      return next;
    });
    setNotice({ type: 'ok', text: `Hari ke-${selected} dikembalikan ke isi bawaan.` });
  }

  function download() {
    const json = JSON.stringify(finalizeForExport(days ?? []), null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tadabbur-30.json';
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ type: 'ok', text: 'Cadangan diunduh. Berkas ini bisa dipakai sebagai isi bawaan di public/content/tadabbur-30.json.' });
  }

  async function importFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = normalizeDays(JSON.parse(await file.text()));
      if (window.confirm('Ganti seluruh isi editor dengan berkas ini? (Belum dipublikasikan sampai Anda menekan Publikasikan.)')) {
        setDays(next);
        setNotice({ type: 'ok', text: `Berkas ${file.name} dimuat ke editor. Tekan Publikasikan untuk menayangkannya.` });
      }
    } catch {
      setNotice({ type: 'error', text: 'Berkas bukan JSON yang valid.' });
    }
  }

  function discardDraft() {
    if (!window.confirm('Buang perubahan yang belum dipublikasikan dan muat ulang versi yang sedang tayang?')) return;
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* abaikan */
    }
    setDays(live);
    setUsingDraft(false);
    setNotice({ type: 'ok', text: 'Draf dibuang.' });
  }

  const chipCls = (d: TadabburDay) => {
    const c = dayCompleteness(d);
    const bg = c === 'lengkap' ? 'bg-zamrud-600 text-white' : c === 'sebagian' ? 'bg-emas-300 text-zinc-900' : 'bg-zinc-200 text-zinc-700 dark:bg-zamrud-800 dark:text-zinc-200';
    return `${bg} ${d.day === selected ? 'outline outline-2 outline-offset-2 outline-zamrud-700 dark:outline-zamrud-300' : ''}`;
  };

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Konten Tadabbur</h2>
        <p className="text-sm opacity-70">{completeCount} dari {TOTAL_DAYS} hari lengkap. Ubah isi, unggah audio, lalu tekan Publikasikan agar tayang tanpa deploy ulang.</p>
      </header>

      {dbUnavailable && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          Tabel tadabbur_content belum tersedia. Jalankan 0005_premium_audio_konten.sql agar bisa mempublikasikan.
        </p>
      )}
      {usingDraft && (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Memuat draf yang belum dipublikasikan dari browser ini.
        </p>
      )}

      <section aria-label="Pilih hari" className={card}>
        <div className="grid grid-cols-6 gap-2">
          {days.map((d) => (
            <button key={d.day} type="button" onClick={() => setSelected(d.day)} aria-pressed={d.day === selected} aria-label={`Hari ${d.day}, ${dayCompleteness(d)}${overridden.has(d.day) ? ', diubah admin' : ''}`} className={`relative min-h-[44px] rounded-lg text-sm font-semibold ${chipCls(d)}`}>
              {d.day}
              {overridden.has(d.day) && <span aria-hidden="true" className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emas-500" />}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs opacity-60">Hijau: lengkap. Kuning: sebagian. Abu-abu: kosong. Titik emas: sudah diubah admin (menimpa bawaan).</p>
      </section>

      <section aria-label={`Editor hari ${selected}`} className={card}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold">Hari {selected}</h3>
            <p className="mb-3 text-xs opacity-60">{curriculumTheme(selected)}</p>
          </div>
          {overridden.has(selected) && (
            <button type="button" disabled={busy} onClick={() => void resetDay()} className={btn}>Kembalikan ke bawaan</button>
          )}
        </div>

        {missing.length > 0 && <p className="mb-3 rounded-lg bg-zinc-100 p-2 text-xs dark:bg-zamrud-950">Belum diisi: {missing.join(', ')}</p>}

        <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-60">Ayat</h4>
        <Field id="f-arab" label="Teks Arab" rtl multiline value={cur.ayat.arab} onChange={(v) => edit((d) => ({ ...d, ayat: { ...d.ayat, arab: v } }))} />
        <Field id="f-latin" label="Latin" multiline value={cur.ayat.latin} onChange={(v) => edit((d) => ({ ...d, ayat: { ...d.ayat, latin: v } }))} />
        <Field id="f-terjemah" label="Terjemah" multiline value={cur.ayat.terjemah} onChange={(v) => edit((d) => ({ ...d, ayat: { ...d.ayat, terjemah: v } }))} />
        <div className="grid grid-cols-2 gap-3">
          <Field id="f-surah" label="Surah" value={cur.ayat.surah} onChange={(v) => edit((d) => ({ ...d, ayat: { ...d.ayat, surah: v } }))} />
          <Field id="f-ayatno" label="Nomor ayat" type="number" value={cur.ayat.ayat_number ? String(cur.ayat.ayat_number) : ''} onChange={(v) => edit((d) => ({ ...d, ayat: { ...d.ayat, ayat_number: Math.max(0, Math.trunc(Number(v)) || 0) } }))} />
        </div>
        <AudioField id="f-audio-ayat" label="Audio ayat (opsional)" kind="ayat" day={selected} value={cur.audio_ayat_url} onChange={(url) => edit((d) => ({ ...d, audio_ayat_url: url }))} />

        <h4 className="mb-2 mt-4 text-sm font-semibold uppercase tracking-wide opacity-60">Kosakata</h4>
        <div className="grid grid-cols-2 gap-3">
          <Field id="f-kata" label="Kata (Arab)" rtl value={cur.kosakata.kata} onChange={(v) => edit((d) => ({ ...d, kosakata: { ...d.kosakata, kata: v } }))} />
          <Field id="f-root" label="Akar kata" rtl value={cur.kosakata.root} onChange={(v) => edit((d) => ({ ...d, kosakata: { ...d.kosakata, root: v } }))} />
        </div>
        <Field id="f-arti" label="Arti" value={cur.kosakata.arti} onChange={(v) => edit((d) => ({ ...d, kosakata: { ...d.kosakata, arti: v } }))} />
        <AudioField id="f-audio-kata" label="Audio kosakata (opsional)" kind="kosakata" day={selected} value={cur.kosakata.audio_url} onChange={(url) => edit((d) => ({ ...d, kosakata: { ...d.kosakata, audio_url: url } }))} />

        <h4 className="mb-2 mt-4 text-sm font-semibold uppercase tracking-wide opacity-60">Struktur ayat</h4>
        <Field id="f-judul" label="Judul" value={cur.struktur.judul} onChange={(v) => edit((d) => ({ ...d, struktur: { ...d.struktur, judul: v } }))} />
        <Field id="f-penjelasan" label="Penjelasan" multiline value={cur.struktur.penjelasan} onChange={(v) => edit((d) => ({ ...d, struktur: { ...d.struktur, penjelasan: v } }))} />

        <h4 className="mb-2 mt-4 text-sm font-semibold uppercase tracking-wide opacity-60">Refleksi</h4>
        <Field id="f-refleksi" label="Pertanyaan refleksi" multiline value={cur.refleksi_prompt} onChange={(v) => edit((d) => ({ ...d, refleksi_prompt: v }))} />

        <div className="mt-3 flex gap-3">
          <button type="button" disabled={selected <= 1} onClick={() => setSelected((n) => n - 1)} className={`${btn} flex-1`}>‹ Hari {selected - 1}</button>
          <button type="button" disabled={selected >= TOTAL_DAYS} onClick={() => setSelected((n) => n + 1)} className={`${btn} flex-1`}>Hari {selected + 1} ›</button>
        </div>
      </section>

      <section className={card} aria-label="Publikasi">
        {notice && (
          <p role={notice.type === 'error' ? 'alert' : 'status'} className={`mb-3 rounded-lg p-3 text-sm ${notice.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200' : 'bg-zamrud-50 text-zamrud-800 dark:bg-zamrud-950 dark:text-zamrud-100'}`}>{notice.text}</p>
        )}
        <button type="button" disabled={busy || changed.length === 0 || dbUnavailable} onClick={() => void publish()} className="min-h-[48px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-50">
          {busy ? 'Menyimpan…' : changed.length === 0 ? 'Tidak ada perubahan' : `Publikasikan ${changed.length} hari yang diubah`}
        </button>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" onClick={download} className={btn}>Unduh JSON</button>
          <label className={`${btn} flex cursor-pointer items-center justify-center`}>
            Impor
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void importFile(e)} />
          </label>
          <button type="button" onClick={discardDraft} disabled={changed.length === 0 && !usingDraft} className={btn}>Buang draf</button>
        </div>
        <p className="mt-3 text-xs opacity-60">Perubahan tersimpan otomatis sebagai draf di browser ini sebelum dipublikasikan. File audio disimpan di Supabase Storage (maks. 10 MB per file).</p>
      </section>
    </div>
  );
}
