import { useCompanion } from '../hooks/useCompanion';
import { formatClock, pad2, splitCountdown, zoneLabel, type City, type Phase } from '../lib/prayer';

const PHASE_TEXT: Record<Phase, { title: string; hint: string }> = {
  sahur: { title: 'Waktu sahur', hint: 'Masih ada waktu untuk sahur dan berniat.' },
  imsak: { title: 'Sudah imsak', hint: 'Waktu imsak telah masuk, hentikan makan dan minum.' },
  puasa: { title: 'Sedang berpuasa', hint: 'Semoga puasa hari ini dimudahkan.' },
  malam: { title: 'Malam hari', hint: 'Semoga diberi kekuatan untuk tarawih dan tadarus.' },
};

interface Props {
  city: City;
  compact?: boolean;
}

/** Hitung mundur ke imsak atau berbuka berdasarkan jadwal kota. */
export default function CountdownCard({ city, compact }: Props) {
  const { now, today, info } = useCompanion(city);
  const { h, m, s } = splitCountdown(info.target.getTime() - now.getTime());
  const justBroke = info.phase === 'malam' && now.getTime() - today.maghrib.getTime() < 30 * 60_000;
  const text = PHASE_TEXT[info.phase];

  return (
    <section
      aria-label="Hitung mundur"
      className="rounded-2xl bg-gradient-to-br from-zamrud-700 to-zamrud-900 p-5 text-white shadow-sm"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-emas-300">{justBroke ? 'Waktu berbuka telah tiba' : text.title}</p>
      <p className="mt-1 text-sm opacity-90">
        {info.targetLabel} pukul {formatClock(info.target, city.tz)} {zoneLabel(city.tz)}
      </p>
      <p
        role="timer"
        aria-live="off"
        aria-label={`${h} jam ${m} menit ${s} detik menuju ${info.targetLabel}`}
        className={`mt-2 font-bold tabular-nums ${compact ? 'text-3xl' : 'text-5xl'}`}
      >
        {pad2(h)}:{pad2(m)}:{pad2(s)}
      </p>
      {!compact && <p className="mt-2 text-sm opacity-80">{justBroke ? 'Silakan berbuka. Selamat menikmati.' : info.phase === 'malam' ? `Menuju imsak besok. ${text.hint}` : text.hint}</p>}
      <p className="mt-2 text-xs opacity-70">{city.name}</p>
    </section>
  );
}
