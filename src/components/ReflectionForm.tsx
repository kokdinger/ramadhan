import { useState, type FormEvent } from 'react';
import { MAX_REFLECTION_LENGTH } from '../lib/tadabbur';

interface Props {
  prompt: string;
  /** Teks tersimpan (kosong jika belum ada). */
  initial: string;
  onSave: (text: string) => Promise<string | null>;
  onMarkTracker: () => Promise<string | null>;
}

export default function ReflectionForm({ prompt, initial, onSave, onMarkTracker }: Props) {
  const [text, setText] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [mark, setMark] = useState<'idle' | 'busy' | 'done'>('idle');
  const [markError, setMarkError] = useState<string | null>(null);

  const dirty = text.trim() !== initial.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const msg = await onSave(text);
    setSaving(false);
    if (msg) setError(msg);
    else {
      setSaved(true);
      setMark('idle');
    }
  }

  async function markTracker() {
    setMark('busy');
    setMarkError(null);
    const msg = await onMarkTracker();
    if (msg) {
      setMarkError(msg);
      setMark('idle');
    } else setMark('done');
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <p className="mb-3 rounded-lg bg-zamrud-50 p-3 text-sm dark:bg-zamrud-950">{prompt}</p>
      <label htmlFor="refleksi" className="sr-only">Tulis refleksi Anda</label>
      <textarea
        id="refleksi"
        value={text}
        maxLength={MAX_REFLECTION_LENGTH}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="Tulis refleksi Anda di sini…"
        className="min-h-[140px] w-full rounded-lg border border-zinc-300 bg-white p-3 text-base text-zinc-900 outline-none focus:border-zamrud-600 focus:ring-2 focus:ring-zamrud-300 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100"
      />
      <p className="mb-3 text-right text-xs opacity-60">
        {text.length}/{MAX_REFLECTION_LENGTH}
      </p>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>
      )}

      <button
        type="submit"
        disabled={saving || !dirty || text.trim() === ''}
        className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-50"
      >
        {saving ? 'Menyimpan…' : initial ? 'Perbarui refleksi' : 'Simpan refleksi'}
      </button>

      {saved && !dirty && (
        <div role="status" className="mt-3 text-sm">
          <p className="font-semibold text-zamrud-700 dark:text-emas-400">Refleksi tersimpan ✓</p>
          {mark === 'done' ? (
            <p className="opacity-70">Tugas Tadabbur hari ini sudah dicentang di tracker.</p>
          ) : (
            <button
              type="button"
              onClick={() => void markTracker()}
              disabled={mark === 'busy'}
              className="mt-1 min-h-[44px] text-left font-medium text-zamrud-700 underline dark:text-emas-400"
            >
              {mark === 'busy' ? 'Mencentang…' : 'Centang tugas Tadabbur hari ini di tracker'}
            </button>
          )}
          {markError && <p role="alert" className="text-red-600 dark:text-red-300">{markError}</p>}
        </div>
      )}
    </form>
  );
}
