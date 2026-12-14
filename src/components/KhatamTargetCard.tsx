import type { Plan } from '../lib/khatam';
import { formatShortID } from '../lib/hijri';

interface Props {
  plan: Plan;
  mulai: string;
}

const juzText = (pages: number) => `${(pages / 20).toFixed(1).replace('.', ',')} juz`;

export default function KhatamTargetCard({ plan, mulai }: Props) {
  const box = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

  if (plan.state === 'selesai') {
    return (
      <div className={box}>
        <p className="font-arab text-2xl text-emas-500" lang="ar" dir="rtl">تقبل الله منا ومنكم</p>
        <p className="mt-1 font-semibold">Alhamdulillah, khatam! 🎉</p>
        <p className="text-sm opacity-70">Anda menyelesaikan 604 halaman. Anda bisa memulai khatam baru di pengaturan di bawah.</p>
      </div>
    );
  }

  if (plan.state === 'belum_mulai') {
    return (
      <div className={box}>
        <p className="font-semibold">Khatam dimulai {formatShortID(mulai)}</p>
        <p className="text-sm opacity-70">Jatah hari pertama: {plan.adaptiveToday} halaman ({juzText(plan.adaptiveToday)}).</p>
      </div>
    );
  }

  if (plan.state === 'lewat_tenggat') {
    return (
      <div className={box}>
        <p className="font-semibold">Target {plan.targetDays} hari sudah terlewati</p>
        <p className="text-sm opacity-70">
          Sisa {plan.remaining} halaman. Perpanjang jumlah hari atau atur ulang di pengaturan di bawah.
        </p>
      </div>
    );
  }

  const done = plan.leftToday === 0;
  const behind = plan.behindBy > 0;
  const ahead = plan.behindBy < 0;

  return (
    <div className={box}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-60">
        Hari ke-{plan.dayIndex} dari {plan.targetDays}
      </p>

      {done ? (
        <p className="mt-1 text-lg font-bold text-zamrud-700 dark:text-emas-400">Target hari ini tercapai ✓</p>
      ) : (
        <p className="mt-1 text-lg font-bold">
          Baca {plan.leftToday} halaman lagi <span className="text-sm font-medium opacity-70">({juzText(plan.leftToday)})</span>
        </p>
      )}

      <p className="text-sm opacity-70">
        Jatah hari ini {plan.adaptiveToday} halaman · sudah {plan.pagesToday}
      </p>

      <ul className="mt-3 space-y-1 text-sm">
        {behind && (
          <li className="text-emas-600 dark:text-emas-400">
            Tertinggal {plan.behindBy} halaman dari jadwal awal ({plan.originalToday} hal/hari). Jatah sudah disesuaikan.
          </li>
        )}
        {ahead && <li className="text-zamrud-700 dark:text-zamrud-300">Unggul {-plan.behindBy} halaman dari jadwal awal.</li>}
        {!behind && !ahead && <li className="opacity-70">Sesuai jadwal awal.</li>}
        {plan.adaptiveTomorrow !== null && (
          <li className="opacity-70">
            Jika berhenti sekarang, jatah besok {plan.adaptiveTomorrow} halaman. Sisa {plan.remaining} halaman dalam{' '}
            {plan.daysLeft - 1} hari.
          </li>
        )}
        {plan.adaptiveTomorrow === null && <li className="opacity-70">Hari terakhir. Sisa {plan.remaining} halaman.</li>}
      </ul>
    </div>
  );
}
