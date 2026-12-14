interface Props {
  current: number;
  longest: number;
}

export default function StreakCard({ current, longest }: Props) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 dark:bg-zamrud-900 dark:ring-zamrud-800">
      <span aria-hidden="true" className="text-3xl">
        {current > 0 ? '🔥' : '🌱'}
      </span>
      <div className="flex-1">
        <p className="text-lg font-bold">
          {current} <span className="text-sm font-medium opacity-70">hari beruntun</span>
        </p>
        <p className="text-xs opacity-70">Rekor terpanjang: {longest} hari</p>
      </div>
    </div>
  );
}
