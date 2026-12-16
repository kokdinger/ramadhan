import { Link } from 'react-router-dom';
import CountdownCard from '../components/CountdownCard';
import ProgressRing from '../components/ProgressRing';
import StreakCard from '../components/StreakCard';
import { useAuth } from '../hooks/useAuth';
import { useCity } from '../hooks/useCity';
import { useKhatam } from '../hooks/useKhatam';
import { useSubscription } from '../hooks/useSubscription';
import { useTadabbur } from '../hooks/useTadabbur';
import { useTracker } from '../hooks/useTracker';
import { juzOfPage, TOTAL_PAGES } from '../lib/khatam';
import { formatAyatRef, hasContent } from '../lib/tadabbur';

const card = 'block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const label = 'mb-1 text-xs font-semibold uppercase tracking-wide opacity-60';

function SectionError({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className={card}>
      <p role="alert" className="mb-2 text-sm">{text}</p>
      <button type="button" onClick={onRetry} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 text-sm font-semibold text-white">Coba lagi</button>
    </div>
  );
}

function KhatamCard() {
  const kh = useKhatam();

  if (kh.loading) return <div className={card}><p className="text-sm opacity-60">Memuat target khatam…</p></div>;
  if (kh.loadError) return <SectionError text={`Gagal memuat khatam: ${kh.loadError}`} onRetry={kh.reload} />;

  return (
    <Link to="/khatam" className={card}>
      <p className={label}>Target khatam</p>
      {!kh.plan ? (
        <>
          <p className="font-semibold">Belum diatur</p>
          <p className="text-sm text-zamrud-700 underline dark:text-emas-400">Atur target khatam ›</p>
        </>
      ) : (
        <>
          <p className="font-semibold">
            {kh.plan.state === 'selesai'
              ? 'Khatam, alhamdulillah 🎉'
              : kh.plan.state === 'belum_mulai'
                ? 'Belum dimulai'
                : kh.plan.state === 'lewat_tenggat'
                  ? `Target terlewati, sisa ${kh.plan.remaining} halaman`
                  : kh.plan.leftToday === 0
                    ? 'Target hari ini tercapai ✓'
                    : `Baca ${kh.plan.leftToday} halaman lagi hari ini`}
          </p>
          <p className="text-sm opacity-70">
            Halaman {kh.posNow}/{TOTAL_PAGES}
            {kh.posNow > 0 && ` · Juz ${juzOfPage(kh.posNow)}`}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zamrud-100 dark:bg-zamrud-800" aria-hidden="true">
            <div className="h-full rounded-full bg-zamrud-600 transition-[width] duration-700 motion-reduce:transition-none dark:bg-zamrud-400" style={{ width: `${(kh.posNow / TOTAL_PAGES) * 100}%` }} />
          </div>
        </>
      )}
    </Link>
  );
}

function TadabburCard() {
  const td = useTadabbur();

  if (td.loading) return <div className={card}><p className="text-sm opacity-60">Memuat tadabbur…</p></div>;
  if (td.error || !td.days) return <SectionError text={`Gagal memuat tadabbur: ${td.error ?? 'konten tidak tersedia'}`} onRetry={td.reload} />;

  const day = td.days[td.defaultDay - 1];
  const reflected = td.journal.byDay.has(td.defaultDay);

  return (
    <Link to={`/tadabbur?hari=${td.defaultDay}`} className={card}>
      <p className={label}>Tadabbur hari ke-{td.defaultDay}</p>
      {day && hasContent(day) ? (
        <>
          <p lang="ar" dir="rtl" className="font-arab text-2xl leading-loose text-zamrud-900 dark:text-emas-300">{day.kosakata.kata || day.ayat.arab}</p>
          <p className="text-sm">{day.kosakata.arti || day.ayat.terjemah}</p>
          <p className="text-xs opacity-60">{formatAyatRef(day)}</p>
          <p className="mt-2 text-sm font-medium text-zamrud-700 dark:text-emas-400">{reflected ? 'Refleksi sudah ditulis ✓' : 'Buka kartu dan tulis refleksi ›'}</p>
        </>
      ) : (
        <p className="text-sm opacity-70">Materi hari ini belum tersedia.</p>
      )}
    </Link>
  );
}

function PremiumTeaser() {
  return (
    <Link to="/pengaturan#premium" className={card}>
      <p className={`${label} text-emas-600 dark:text-emas-400`}>Premium</p>
      <p className="font-semibold">Buka khatam, tadabbur, jurnal, dan tracker kustom</p>
      <p className="text-sm opacity-70">Tracker ibadah harian tetap gratis. Langganan lewat tautan pembelian di Pengaturan.</p>
      <p className="mt-1 text-sm font-medium text-zamrud-700 underline dark:text-emas-400">Lihat cara berlangganan ›</p>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { city } = useCity();
  const sub = useSubscription();
  const tr = useTracker();

  const nama = ((user?.user_metadata?.nama as string | undefined) ?? user?.email?.split('@')[0] ?? '').split(' ')[0];
  const done = tr.tasks.filter((t) => tr.doneMap[t.id]).length;
  const total = tr.tasks.length;

  return (
    <div className="space-y-4 px-4 pb-6 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Assalamu’alaikum{nama && `, ${nama}`}</h2>
        {tr.hijri && <p className="text-sm opacity-70">{tr.hijri.day} {tr.hijri.monthName} {tr.hijri.year} H</p>}
      </header>

      {city ? (
        <Link to="/ramadan" aria-label="Buka Ramadan Companion" className="block">
          <CountdownCard city={city} compact />
        </Link>
      ) : (
        <Link to="/ramadan" className={card}>
          <p className={label}>Ramadan Companion</p>
          <p className="font-semibold">Hitung mundur berbuka dan pengingat sahur</p>
          <p className="text-sm text-zamrud-700 underline dark:text-emas-400">Atur lokasi ›</p>
        </Link>
      )}

      {tr.loading ? (
        <div className={card}><p className="text-sm opacity-60">Memuat ibadah hari ini…</p></div>
      ) : tr.loadError ? (
        <SectionError text={`Gagal memuat tracker: ${tr.loadError}`} onRetry={tr.reload} />
      ) : (
        <>
          <Link to="/tracker" className={`${card} flex items-center gap-4`}>
            <ProgressRing value={total > 0 ? done / total : 0} label={tr.hijri ? `${done}/${total}` : '–'} sublabel="tugas" size={104} stroke={10} />
            <div>
              <p className={label}>Ibadah hari ini</p>
              <p className="font-semibold">{!tr.hijri ? 'Tanggal di luar kalender' : done === total ? 'Semua tugas selesai ✓' : `${total - done} tugas lagi`}</p>
              <p className="text-sm text-zamrud-700 underline dark:text-emas-400">Buka tracker ›</p>
            </div>
          </Link>
          <StreakCard current={tr.streak.current} longest={tr.streak.longest} />
        </>
      )}

      {sub.loading ? null : sub.hasAccess ? (
        <>
          <KhatamCard />
          <TadabburCard />
        </>
      ) : (
        <PremiumTeaser />
      )}
    </div>
  );
}
