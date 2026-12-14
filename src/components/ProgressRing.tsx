interface Props {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  label: string;
  sublabel?: string;
}

export default function ProgressRing({ value, size = 132, stroke = 12, label, sublabel }: Props) {
  const clamped = Math.min(1, Math.max(0, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const complete = clamped >= 1;

  return (
    <div
      // key berubah saat selesai → animasi "pop" diputar ulang
      key={complete ? 'selesai' : 'berjalan'}
      className={`relative inline-flex items-center justify-center ${
        complete ? 'animate-ring-pop motion-reduce:animate-none' : ''
      }`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}${sublabel ? `, ${sublabel}` : ''}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-zamrud-100 dark:stroke-zamrud-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className={`transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none ${
            complete ? 'stroke-emas-500' : 'stroke-zamrud-600 dark:stroke-zamrud-400'
          }`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold">{label}</span>
        {sublabel && <span className="text-xs opacity-70">{sublabel}</span>}
      </div>
    </div>
  );
}
