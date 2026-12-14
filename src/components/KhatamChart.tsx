import { TOTAL_PAGES } from '../lib/khatam';

interface Props {
  targetDays: number;
  /** Posisi di akhir tiap hari; indeks 0 = awal (0). */
  series: number[];
  summary: string;
}

const W = 320;
const H = 190;
const L = 34;
const R = 10;
const T = 10;
const B = 26;

export default function KhatamChart({ targetDays, series, summary }: Props) {
  const domain = Math.max(targetDays, series.length - 1, 1);
  const x = (d: number) => L + ((W - L - R) * d) / domain;
  const y = (p: number) => T + (H - T - B) * (1 - p / TOTAL_PAGES);

  const actual = series.map((p, k) => `${x(k)},${y(p)}`).join(' ');
  const plan = `${x(0)},${y(0)} ${x(targetDays)},${y(TOTAL_PAGES)}`;
  const grid = [0.25, 0.5, 0.75, 1];
  const last = series[series.length - 1] ?? 0;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="w-full">
        {grid.map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(TOTAL_PAGES * g)} y2={y(TOTAL_PAGES * g)} className="stroke-zinc-200 dark:stroke-zamrud-800" />
            <text x={L - 4} y={y(TOTAL_PAGES * g) + 3} textAnchor="end" fontSize="9" className="fill-current opacity-60">
              {Math.round(g * 100)}%
            </text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="stroke-zinc-300 dark:stroke-zamrud-700" />

        <polyline points={plan} fill="none" strokeWidth="2" strokeDasharray="5 4" className="stroke-emas-500" />
        {series.length > 1 && (
          <polyline points={actual} fill="none" strokeWidth="2.5" strokeLinejoin="round" className="stroke-zamrud-600 dark:stroke-zamrud-400" />
        )}
        <circle cx={x(series.length - 1)} cy={y(last)} r="4" className="fill-zamrud-600 dark:fill-zamrud-400" />

        <text x={x(0)} y={H - 8} fontSize="9" textAnchor="start" className="fill-current opacity-60">Hari 0</text>
        <text x={x(targetDays / 2)} y={H - 8} fontSize="9" textAnchor="middle" className="fill-current opacity-60">Hari {Math.round(targetDays / 2)}</text>
        <text x={x(targetDays)} y={H - 8} fontSize="9" textAnchor="end" className="fill-current opacity-60">Hari {targetDays}</text>
      </svg>
      <figcaption className="mt-1 flex gap-4 text-xs opacity-70">
        <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-4 bg-zamrud-600" /> Bacaan Anda</span>
        <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-emas-500" /> Jadwal target</span>
      </figcaption>
    </figure>
  );
}
