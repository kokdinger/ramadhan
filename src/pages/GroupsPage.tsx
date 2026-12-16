import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { useGroups } from '../hooks/useGroups';
import { normalizeInviteCode } from '../lib/groups';

const card = 'rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800';

export default function GroupsPage() {
  const g = useGroups();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [name, setName] = useState('');
  const [createMsg, setCreateMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [code, setCode] = useState(() => normalizeInviteCode(params.get('kode') ?? ''));
  const [joinMsg, setJoinMsg] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  async function create(e: FormEvent) {
    e.preventDefault();
    setCreateMsg(null);
    setCreating(true);
    const r = await g.create(name);
    setCreating(false);
    if (r.message) setCreateMsg(r.message);
    else if (r.id) navigate(`/grup/${r.id}`);
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    setJoinMsg(null);
    setJoining(true);
    const r = await g.join(code);
    setJoining(false);
    if (r.message) setJoinMsg(r.message);
    else if (r.id) navigate(`/grup/${r.id}`);
  }

  if (g.loading) return <Spinner label="Memuat grup…" />;

  return (
    <div className="space-y-5 px-4 pb-8 pt-2">
      <header>
        <h2 className="text-xl font-bold text-zamrud-800 dark:text-zamrud-200">Grup tadarus</h2>
        <p className="text-sm opacity-70">Tadarus bersama keluarga dan teman, saling melihat progres dan saling menyemangati.</p>
      </header>

      {g.error && (
        <div className={card}>
          <p role="alert" className="mb-2 text-sm">{g.error}</p>
          <button type="button" onClick={g.reload} className="min-h-[44px] rounded-lg bg-zamrud-700 px-4 text-sm font-semibold text-white">Coba lagi</button>
        </div>
      )}

      <section aria-label="Grup saya">
        <h3 className="mb-2 font-semibold">Grup saya</h3>
        {g.groups.length === 0 ? (
          <p className={`${card} text-sm opacity-80`}>Belum ada grup. Buat grup baru atau masukkan kode undangan dari teman.</p>
        ) : (
          <ul className="space-y-3">
            {g.groups.map((x) => (
              <li key={x.id}>
                <Link to={`/grup/${x.id}`} className={`${card} flex min-h-[56px] items-center justify-between gap-3 hover:ring-zamrud-400`}>
                  <span>
                    <span className="block font-semibold">{x.name}</span>
                    <span className="text-xs opacity-60">{x.member_count} anggota{x.role === 'owner' ? ' · Anda pemilik' : ''}</span>
                  </span>
                  <span aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-label="Gabung grup">
        <h3 className="mb-2 font-semibold">Gabung dengan kode undangan</h3>
        <form onSubmit={(e) => void join(e)} noValidate>
          <FormField id="kode-grup" label="Kode undangan" value={code} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="XXXXX-XXXXX" onChange={(e) => setCode(normalizeInviteCode(e.target.value))} hint="Dengan bergabung, anggota grup bisa melihat progres khatam dan streak Anda. Bisa dimatikan kapan saja di dalam grup." />
          {joinMsg && <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-300">{joinMsg}</p>}
          <button type="submit" disabled={joining || code.length < 10} className="min-h-[44px] w-full rounded-lg bg-zamrud-700 px-4 font-semibold text-white hover:bg-zamrud-800 disabled:opacity-60">
            {joining ? 'Memproses…' : 'Gabung grup'}
          </button>
        </form>
      </section>

      <section className={card} aria-label="Buat grup">
        <h3 className="mb-2 font-semibold">Buat grup baru</h3>
        <form onSubmit={(e) => void create(e)} noValidate>
          <FormField id="nama-grup" label="Nama grup" maxLength={50} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mis. Keluarga Besar" hint="Maksimal 3 grup yang Anda buat dan 30 anggota per grup." />
          {createMsg && <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-300">{createMsg}</p>}
          <button type="submit" disabled={creating || name.trim() === ''} className="min-h-[44px] w-full rounded-lg border border-zinc-300 px-4 font-semibold disabled:opacity-60 dark:border-zamrud-700">
            {creating ? 'Membuat…' : 'Buat grup'}
          </button>
        </form>
      </section>
    </div>
  );
}
