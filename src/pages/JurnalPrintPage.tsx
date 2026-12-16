import { useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useTadabbur } from '../hooks/useTadabbur';
import { formatAyatRef, hasContent } from '../lib/tadabbur';

function fmt(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(iso));
}

/**
 * Halaman cetak jurnal. PDF dibuat lewat dialog cetak browser ("Simpan sebagai PDF"),
 * sehingga teks Arab tampil benar dan berkasnya kecil dan tajam.
 * Sengaja memakai warna terang tetap agar hasil cetak tidak terpengaruh mode gelap.
 */
export default function JurnalPrintPage() {
  const { user } = useAuth();
  const t = useTadabbur();
  const [showAyat, setShowAyat] = useState(true);
  const [showKosakata, setShowKosakata] = useState(true);
  const [showPrompt, setShowPrompt] = useState(true);

  if (t.loading) return <Spinner label="Menyiapkan jurnal…" />;
  if (t.error) {
    return (
      <div className="px-4 py-10 text-center">
        <p role="alert" className="mb-3 text-sm">Gagal memuat jurnal: {t.error}</p>
        <button type="button" onClick={t.reload} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 font-semibold text-white">Coba lagi</button>
      </div>
    );
  }

  const nama = (user?.user_metadata?.nama as string | undefined) ?? user?.email ?? '';
  const entries = t.journal.entries;

  function print() {
    const run = () => window.print();
    if (document.fonts?.ready) void document.fonts.ready.then(run);
    else run();
  }

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <div className="print:hidden border-b border-zinc-200 bg-zinc-50 px-4 py-3">
        <div className="mx-auto max-w-2xl space-y-3">
          <Link to="/jurnal" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-emerald-800">← Kembali ke jurnal</Link>
          <fieldset className="space-y-1">
            <legend className="text-sm font-semibold">Isi yang disertakan</legend>
            {[
              { label: 'Ayat dan terjemah', value: showAyat, set: setShowAyat },
              { label: 'Kosakata', value: showKosakata, set: setShowKosakata },
              { label: 'Pertanyaan refleksi', value: showPrompt, set: setShowPrompt },
            ].map((o) => (
              <label key={o.label} className="flex min-h-[44px] items-center gap-3 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-emerald-700" checked={o.value} onChange={(e) => o.set(e.target.checked)} />
                {o.label}
              </label>
            ))}
          </fieldset>
          <button type="button" onClick={print} disabled={entries.length === 0} className="min-h-[48px] w-full rounded-lg bg-emerald-700 px-4 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
            Cetak atau simpan sebagai PDF
          </button>
          <p className="text-xs text-zinc-600">Di jendela cetak, pilih tujuan "Simpan sebagai PDF" (di iPhone: Bagikan, lalu Cetak, lalu cubit pratinjau untuk membuat PDF).</p>
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-6 py-8">
        <header className="mb-8 border-b-2 border-emerald-700 pb-4 text-center">
          <p className="text-3xl text-amber-600" style={{ fontFamily: "'Amiri', serif" }} lang="ar" dir="rtl">بسم الله الرحمن الرحيم</p>
          <h1 className="mt-2 text-2xl font-bold text-emerald-900">Jurnal Tadabbur</h1>
          <p className="text-sm text-zinc-600">Ramadan &amp; Tadabbur 30 Hari</p>
          {nama && <p className="mt-1 text-sm">{nama}</p>}
          <p className="text-xs text-zinc-500">Dicetak {fmt(new Date().toISOString())} · {entries.length} refleksi</p>
        </header>

        {entries.length === 0 ? (
          <p className="text-center text-sm text-zinc-600">Belum ada refleksi untuk dicetak.</p>
        ) : (
          entries.map((e) => {
            const day = t.days?.[e.day_number - 1];
            const content = day && hasContent(day) ? day : null;
            return (
              <article key={e.day_number} className="mb-8 break-inside-avoid">
                <h2 className="text-lg font-bold text-emerald-900">
                  Hari ke-{e.day_number}
                  {content && formatAyatRef(content) && <span className="ml-2 text-sm font-normal text-zinc-600">{formatAyatRef(content)}</span>}
                </h2>

                {content && showAyat && (
                  <div className="mt-2 rounded-lg bg-emerald-50 p-3">
                    <p className="text-center text-2xl leading-loose" style={{ fontFamily: "'Amiri', serif" }} lang="ar" dir="rtl">{content.ayat.arab}</p>
                    <p className="mt-1 text-center text-sm">{content.ayat.terjemah}</p>
                  </div>
                )}
                {content && showKosakata && content.kosakata.kata && (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">Kosakata: </span>
                    <span style={{ fontFamily: "'Amiri', serif", fontSize: '1.15em' }} lang="ar">{content.kosakata.kata}</span> ({content.kosakata.arti})
                  </p>
                )}
                {content && showPrompt && content.refleksi_prompt && (
                  <p className="mt-2 text-sm italic text-zinc-600">Pertanyaan: {content.refleksi_prompt}</p>
                )}

                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Refleksi saya</p>
                <p className="whitespace-pre-line text-sm leading-relaxed">{e.reflection}</p>
                <p className="mt-1 text-xs text-zinc-500">Ditulis {fmt(e.created_at)}</p>
              </article>
            );
          })
        )}
      </main>
    </div>
  );
}
