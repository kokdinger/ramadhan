import { useEffect, useRef, useState } from 'react';
import { formatClock } from '../lib/tadabbur';

interface Props {
  src: string;
  /** Untuk label aksesibilitas, mis. "ayat" atau "kosakata". */
  label: string;
}

const SPEEDS = [1, 0.75, 0.5] as const;

export default function AudioPlayer({ src, label }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setTime(0);
    setDuration(0);
    setFailed(false);
  }, [src]);

  if (!src) {
    return <p className="text-xs opacity-60">Audio {label} belum tersedia.</p>;
  }

  function toggle() {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      document.querySelectorAll('audio').forEach((el) => {
        if (el !== a) el.pause();
      });
      setFailed(false);
      a.playbackRate = SPEEDS[speedIdx] ?? 1;
      a.play().catch(() => setFailed(true));
    } else {
      a.pause();
    }
  }

  function cycleSpeed() {
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    if (ref.current) ref.current.playbackRate = SPEEDS[next] ?? 1;
  }

  return (
    <div className="flex items-center gap-3">
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setTime(0);
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => {
          setFailed(true);
          setPlaying(false);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? 'Jeda' : 'Putar'} audio ${label}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zamrud-700 text-white hover:bg-zamrud-800"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>

      <div className="min-w-0 flex-1">
        {failed ? (
          <p role="alert" className="text-xs text-red-600 dark:text-red-300">Audio belum tersedia atau gagal dimuat.</p>
        ) : (
          <>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={Math.min(time, duration > 0 ? duration : 1)}
              disabled={duration === 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTime(v);
                if (ref.current) ref.current.currentTime = v;
              }}
              aria-label={`Posisi audio ${label}`}
              className="w-full accent-zamrud-600"
            />
            <p className="text-xs opacity-60">
              {formatClock(time)} / {formatClock(duration)}
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={cycleSpeed}
        aria-label={`Kecepatan audio ${SPEEDS[speedIdx]} kali, ketuk untuk mengubah`}
        className="min-h-[44px] min-w-[44px] rounded-lg border border-zinc-300 text-xs font-semibold dark:border-zamrud-700"
      >
        {SPEEDS[speedIdx]}×
      </button>
    </div>
  );
}
