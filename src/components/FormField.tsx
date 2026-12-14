import type { InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
}

export default function FormField({ id, label, hint, ...inputProps }: Props) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className="min-h-[44px] w-full rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 outline-none focus:border-zamrud-600 focus:ring-2 focus:ring-zamrud-300 dark:border-zamrud-700 dark:bg-zamrud-950 dark:text-zinc-100"
        {...inputProps}
      />
      {hint && <p className="mt-1 text-xs opacity-60">{hint}</p>}
    </div>
  );
}
