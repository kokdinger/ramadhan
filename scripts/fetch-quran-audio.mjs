#!/usr/bin/env node
/**
 * Ambil teks ayat + audio untuk konten tadabbur dari API gratis, lalu simpan
 * audio secara lokal di public/audio/ayat/SSS-AAA.mp3 (SSS = nomor surah,
 * AAA = nomor ayat, 3 digit). File di public/ ikut ter-deploy ke Cloudflare
 * Pages (batas 25 MiB per file, 20.000 file) dan tercakup service worker.
 *
 * Sumber (gratis, tanpa API key):
 *   - Teks Arab Uthmani, transliterasi latin, terjemahan Indonesia:
 *     https://api.alquran.cloud  (quran-uthmani, en.transliteration, id.indonesian)
 *   - Audio per ayat, qari Mishary Alafasy 128 kbps: https://everyayah.com
 *     (cadangan: URL audio dari api.alquran.cloud)
 *
 * Pemakaian:
 *   npm run fetch:quran                    # semua hari yang punya surah + nomor ayat
 *   npm run fetch:quran -- --day 4         # satu hari saja
 *   npm run fetch:quran -- --force         # unduh ulang walau file sudah ada
 *   npm run fetch:quran -- --refresh-text  # timpa teks lama dengan versi API
 */

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'public', 'content', 'tadabbur-30.json');
const AUDIO_DIR = join(ROOT, 'public', 'audio', 'ayat');

const argv = process.argv.slice(2);
const dayIndex = argv.indexOf('--day');
const dayArg = dayIndex >= 0 ? Number(argv[dayIndex + 1]) : null;
const FORCE = argv.includes('--force');
const REFRESH_TEXT = argv.includes('--refresh-text');

const pad3 = (n) => String(n).padStart(3, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, attempts = 3) {
  for (let n = 1; n <= attempts; n++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (n === attempts) throw err;
      await sleep(400 * n);
    }
  }
}

function normalizeName(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1'); // "ikhlaas" -> "ikhlas"
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Cocokkan nama surah Indonesia/Inggris di JSON dengan daftar surah API. */
function buildSurahResolver(surahs) {
  const list = surahs.map((s) => ({
    number: s.number,
    names: [s.englishName, s.englishNameTranslation].filter(Boolean).map(normalizeName),
  }));
  return (name) => {
    const target = normalizeName(name);
    if (!target) return null;
    let best = { number: null, distance: Infinity };
    for (const s of list) {
      for (const n of s.names) {
        const d = levenshtein(target, n);
        if (d < best.distance) best = { number: s.number, distance: d };
      }
    }
    return best.distance <= 3 ? best.number : null;
  };
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) throw new Error('file terlalu kecil, kemungkinan bukan mp3');
  await writeFile(dest, buf);
  return buf.length;
}


async function main() {
  const days = JSON.parse(await readFile(CONTENT, 'utf8'));
  const surahJson = await getJson('https://api.alquran.cloud/v1/surah');
  const resolveSurah = buildSurahResolver(surahJson.data);

  await mkdir(AUDIO_DIR, { recursive: true });

  const report = [];
  for (const day of days) {
    if (dayArg && day.day !== dayArg) continue;

    const surahName = day.ayat?.surah?.trim() ?? '';
    const ayahNo = Number(day.ayat?.ayat_number ?? 0);
    if (!surahName || !ayahNo) {
      report.push({ day: day.day, status: 'dilewati (ayat belum diisi)' });
      continue;
    }

    const surahNo = Number(day.ayat?.surah_number ?? 0) || resolveSurah(surahName);
    if (!surahNo) {
      report.push({ day: day.day, status: `surah tidak dikenali: "${surahName}" (tambahkan "surah_number")` });
      continue;
    }

    // 1. Teks: Arab Uthmani + transliterasi latin + terjemahan Indonesia.
    try {
      const editions = await getJson(
        `https://api.alquran.cloud/v1/ayah/${surahNo}:${ayahNo}/editions/quran-uthmani,en.transliteration,id.indonesian`,
      );
      const [ar, latin, id] = editions.data ?? [];
      if (REFRESH_TEXT) {
        day.ayat.arab = ar?.text ?? day.ayat.arab;
        day.ayat.latin = latin?.text ?? day.ayat.latin;
        day.ayat.terjemah = id?.text ?? day.ayat.terjemah;
      } else {
        day.ayat.arab = day.ayat.arab?.trim() ? day.ayat.arab : (ar?.text ?? '');
        day.ayat.latin = day.ayat.latin?.trim() ? day.ayat.latin : (latin?.text ?? '');
        day.ayat.terjemah = day.ayat.terjemah?.trim() ? day.ayat.terjemah : (id?.text ?? '');
      }
      day.ayat.surah_number = surahNo;
    } catch (err) {
      report.push({ day: day.day, status: `gagal ambil teks: ${err.message}` });
    }

    // 2. Audio per ayat (Alafasy 128 kbps) disimpan lokal.
    const fileName = `${pad3(surahNo)}-${pad3(ayahNo)}.mp3`;
    const dest = join(AUDIO_DIR, fileName);
    const publicPath = `/audio/ayat/${fileName}`;
    const existing = existsSync(dest) ? (await stat(dest)).size : 0;
    let bytes = existing;
    let source = 'cache';

    if (FORCE || existing === 0) {
      const candidates = [`https://everyayah.com/data/Alafasy_128kbps/${pad3(surahNo)}${pad3(ayahNo)}.mp3`];
      try {
        const ayah = await getJson(`https://api.alquran.cloud/v1/ayah/${surahNo}:${ayahNo}/ar.alafasy`);
        if (ayah?.data?.audio) candidates.push(ayah.data.audio);
      } catch {
        /* cadangan opsional */
      }

      let lastErr = null;
      for (const url of candidates) {
        try {
          bytes = await download(url, dest);
          source = new URL(url).host;
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (lastErr) {
        report.push({ day: day.day, status: `gagal unduh audio: ${lastErr.message}` });
        continue;
      }
    }

    day.audio_ayat_url = publicPath;
    report.push({ day: day.day, ayat: `${surahNo}:${ayahNo}`, audio: publicPath, bytes, source });
  }

  await writeFile(CONTENT, `${JSON.stringify(days, null, 2)}\n`, 'utf8');

  const kosakataTanpaAudio = days.filter((d) => !d.kosakata?.audio_url?.trim()).length;
  console.log(JSON.stringify({ audioDir: 'public/audio/ayat', hasil: report, kosakataTanpaAudio }, null, 2));
  console.log('\nSelesai. Jalankan `npm run build` agar audio ikut ke dist/.');
}

main().catch((err) => {
  console.error('Gagal:', err);
  process.exitCode = 1;
});
