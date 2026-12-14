import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'sistem' | 'terang' | 'gelap';
const KEY = 'tema';

function readMode(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'terang' || v === 'gelap' ? v : 'sistem';
  } catch {
    return 'sistem';
  }
}

function apply(mode: ThemeMode) {
  const dark = mode === 'gelap' || (mode === 'sistem' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(readMode);

  useEffect(() => {
    apply(mode);
    if (mode !== 'sistem') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('sistem');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [mode]);

  const setMode = useCallback((m: ThemeMode) => {
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* abaikan */
    }
    setModeState(m);
  }, []);

  return { mode, setMode };
}
