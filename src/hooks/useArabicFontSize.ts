import { useCallback, useState } from 'react';

const SIZES_REM = [1.5, 1.875, 2.25, 2.75, 3.25] as const;
const KEY = 'ukuran-huruf-arab';
const DEFAULT_LEVEL = 2;

function readLevel(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 && n < SIZES_REM.length ? n : DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

export function useArabicFontSize() {
  const [level, setLevel] = useState(readLevel);

  const change = useCallback((delta: number) => {
    setLevel((cur) => {
      const next = Math.min(SIZES_REM.length - 1, Math.max(0, cur + delta));
      try {
        localStorage.setItem(KEY, String(next));
      } catch {
        /* abaikan */
      }
      return next;
    });
  }, []);

  return {
    size: `${SIZES_REM[level] ?? SIZES_REM[DEFAULT_LEVEL]}rem`,
    canShrink: level > 0,
    canGrow: level < SIZES_REM.length - 1,
    shrink: () => change(-1),
    grow: () => change(1),
  };
}
