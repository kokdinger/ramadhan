import AudioPlayer from '../components/AudioPlayer';
import ReflectionForm from '../components/ReflectionForm';
import Spinner from '../components/Spinner';
import { useArabicFontSize } from '../hooks/useArabicFontSize';
import { useAuth } from '../hooks/useAuth';
import { useTadabbur } from '../hooks/useTadabbur';
import { curriculumTheme } from '../lib/tadabburContent';
import { TADABBUR_DAYS, formatAyatRef, hasContent } from '../lib/tadabbur';
import { markTadabburDoneToday } from '../lib/trackerActions';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';
const h3 = 'mb-2 text-xs font-semibold uppercase tracking-wide opacity-60';

export default function TadabburPage() {
  const t = useTadabbur();
  const font = useArabicFontSize();
  const { user } = useAuth();

  if (t.loading) return <Spinner label="Memuat tadabbur…" />;

  if (t.error || !t.days) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">Gagal memuat data: {t.error ?? 'konten tidak tersedia'}</p>
        <button type="button" onClick={t.reload} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white">
          Coba lagi
        </button>
      </div>
    );
  }

  const n = t.selectedDay;
  const day = t.days[n - 1];
  if (!day) return null;
  const entry = t.journal.byDay.get(n);
  const available = hasContent(day);

  return (
    <div className="space-y-4 px-4 pb-6">
      <header className="pt-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={n <= 1}
            onClick={() => t.setDay(n - 1)}
            aria-label="Hari sebelumnya"
            className="min-h-[44px] min-w-[44px] rounded-lg text-xl disabled:opacity-30"
          >
            ‹
          </button>
          <div className="text-center">
            <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Tadabbur hari ke-{n}</h2>
            <p className="text-xs opacity-60">{curriculumTheme(n)}</p>
          </div>
          <button
            type="button"
            disabled={n >= TADABBUR_DAYS}
            onClick={() => t.setDay(n + 1)}
            aria-label="Hari berikutnya"
            className="min-h-[44px] min-w-[44px] rounded-lg text-xl disabled:opacity-30"
          >
            ›
          </button>
        </div>

        <details className="mt-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-center text-sm font-medium text-zamrud-700 dark:text-emas-400">
            Pilih hari ({t.journal.entries.length}/{TADABBUR_DAYS} sudah direfleksikan)
          </summary>
          <div className="mt-2 grid grid-cols-6 gap-2">
            {Array.from({ length: TADABBUR_DAYS }, (_, i) => i + 1).map((d) => {
              const reflected = t.journal.byDay.has(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => t.setDay(d)}
                  aria-pressed={d === n}
                  aria-label={`Hari ${d}${reflected ? ', sudah direfleksikan' : ''}${d === t.defaultDay ? ', hari ini' : ''}`}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold ${
                    reflected ? 'bg-zamrud-600 text-white' : 'bg-zinc-100 dark:bg-zamrud-900'
                  } ${d === t.defaultDay ? 'ring-2 ring-emas-500' : ''} ${d === n ? 'outline outline-2 outline-offset-1 outline-zamrud-700 dark:outline-zamrud-300' : ''}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </details>
      </header>

      {!available ? (
        <div className={card}>
          <p className="font-semibold">Konten hari ke-{n} belum tersedia</p>
          <p className="text-sm opacity-70">Materi hari ini sedang disiapkan. Anda bisa membuka hari lain.</p>
        </div>
      ) : (
        <>
          <section className={card} aria-label="Ayat">
            <div className="mb-2 flex items-center justify-between">
              <h3 className={`${h3} mb-0`}>Ayat</h3>
              <div className="flex gap-1">
                <button type="button" onClick={font.shrink} disabled={!font.canShrink} aria-label="Perkecil huruf Arab" className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 text-sm font-semibold disabled:opacity-40 dark:border-zamrud-700">A−</button>
                <button type="button" onClick={font.grow} disabled={!font.canGrow} aria-label="Perbesar huruf Arab" className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 text-sm font-semibold disabled:opacity-40 dark:border-zamrud-700">A+</button>
              </div>
            </div>
            <p lang="ar" dir="rtl" className="font-arab text-center text-zamrud-900 dark:text-emas-300" style={{ fontSize: font.size, lineHeight: 2 }}>
              {day.ayat.arab}
            </p>
            <p className="mt-2 text-center text-sm italic opacity-80">{day.ayat.latin}</p>
            <p className="mt-2 text-center">{day.ayat.terjemah}</p>
            <p className="mt-1 text-center text-xs opacity-60">{formatAyatRef(day)}</p>
            <div className="mt-3">
              <AudioPlayer src={day.audio_ayat_url} label="ayat" />
            </div>
          </section>

          <section className={card} aria-label="Bedah kosakata">
            <h3 className={h3}>Bedah kosakata</h3>
            <p lang="ar" dir="rtl" className="font-arab text-center text-zamrud-900 dark:text-emas-300" style={{ fontSize: font.size, lineHeight: 1.8 }}>
              {day.kosakata.kata}
            </p>
            <p className="mt-1 text-center font-semibold">{day.kosakata.arti}</p>
            {day.kosakata.root && (
              <p className="text-center text-sm opacity-70">
                Akar kata: <span lang="ar" dir="rtl" className="font-arab text-lg">{day.kosakata.root}</span>
              </p>
            )}
            <div className="mt-3">
              <AudioPlayer src={day.kosakata.audio_url} label="kosakata" />
            </div>
          </section>

          <section className={card} aria-label="Bedah struktur">
            <h3 className={h3}>Bedah struktur</h3>
            <p className="font-semibold">{day.struktur.judul}</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{day.struktur.penjelasan}</p>
          </section>

          <section className={card} aria-label="Refleksi">
            <h3 className={h3}>Refleksi</h3>
            <ReflectionForm
              key={n}
              prompt={day.refleksi_prompt}
              initial={entry?.reflection ?? ''}
              onSave={(text) => t.journal.save(n, text)}
              onMarkTracker={() => (user ? markTadabburDoneToday(user.id) : Promise.resolve('Belum masuk.'))}
            />
          </section>
        </>
      )}
    </div>
  );
}
