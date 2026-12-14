import { useState, type FormEvent } from 'react';
import FormField from './FormField';

interface Props {
  defaultStart: string;
  defaultDays: number;
  submitLabel: string;
  onSave: (v: { targetDays: number; mulai: string }) => Promise<string | null>;
}

const PRESETS = [20, 30, 40, 60];

export default function KhatamSetupForm({ defaultStart, defaultDays, submitLabel, onSave }: Props) {
  const [days, setDays] = useState(String(defaultDays));
  const [mulai, setMulai] = useState(defaultStart);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!mulai) {
      setError('Pilih tanggal mulai.');
      return;
    }
    setSaving(true);
    setError(null);
    const msg = await onSave({ targetDays: Number(days), mulai });
    setSaving(false);
    if (msg) setError(msg);
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <FormField
        id="khatam-hari"
        label="Target khatam (hari)"
        type="number"
        inputMode="numeric"
        min={1}
        max={365}
        value={days}
        onChange={(e) => setDays(e.target.value)}
      />
      <div className="-mt-2 mb-4 flex flex-wrap gap-2">
        {PRESETS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(String(d))}
            className="min-h-[44px] rounded-full border border-zinc-300 px-4 text-sm dark:border-zamrud-700"
          >
            {d} hari
          </button>
        ))}
      </div>
      <FormField
        id="khatam-mulai"
        label="Mulai tanggal"
        type="date"
        value={mulai}
        onChange={(e) => setMulai(e.target.value)}
        hint="Bacaan sebelum tanggal ini tidak dihitung."
      />
      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60"
      >
        {saving ? 'Menyimpan…' : submitLabel}
      </button>
    </form>
  );
}
