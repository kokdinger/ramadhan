export default function Spinner({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-zamrud-200 border-t-zamrud-600" />
      <span className="text-sm opacity-70">{label}</span>
    </div>
  );
}
