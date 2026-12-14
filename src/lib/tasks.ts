export type TaskGroup = 'salat' | 'ramadan' | 'amalan';

export interface TaskDef {
  id: string;
  label: string;
  group: TaskGroup;
  /** Hanya tampil di bulan Ramadan (bulan Hijriah ke-9). */
  ramadanOnly?: boolean;
}

export const GROUP_LABEL: Record<TaskGroup, string> = {
  salat: 'Salat wajib',
  ramadan: 'Ibadah Ramadan',
  amalan: 'Amalan harian',
};

export const TASKS: readonly TaskDef[] = [
  { id: 'subuh', label: 'Salat Subuh', group: 'salat' },
  { id: 'dzuhur', label: 'Salat Dzuhur', group: 'salat' },
  { id: 'ashar', label: 'Salat Ashar', group: 'salat' },
  { id: 'maghrib', label: 'Salat Maghrib', group: 'salat' },
  { id: 'isya', label: 'Salat Isya', group: 'salat' },
  { id: 'puasa', label: 'Puasa', group: 'ramadan', ramadanOnly: true },
  { id: 'tarawih', label: 'Salat Tarawih', group: 'ramadan', ramadanOnly: true },
  { id: 'tilawah', label: 'Tilawah Al-Qur\u2019an', group: 'amalan' },
  { id: 'tadabbur', label: 'Tadabbur harian', group: 'amalan' },
  { id: 'sedekah', label: 'Sedekah', group: 'amalan' },
  { id: 'zikir_pagi', label: 'Zikir pagi', group: 'amalan' },
  { id: 'zikir_petang', label: 'Zikir petang', group: 'amalan' },
];

export const RAMADAN_MONTH = 9;

export function tasksFor(hijri: { month: number } | null): TaskDef[] {
  const isRamadan = hijri?.month === RAMADAN_MONTH;
  return TASKS.filter((t) => !t.ramadanOnly || isRamadan);
}
