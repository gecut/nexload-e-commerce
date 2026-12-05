export default function Loading() {
  return (
    <div className="site-container min-h-[70svh] space-y-block pt-32" role="status">
      <span className="sr-only">در حال بارگذاری…</span>
      <div className="h-12 w-48 motion-safe:animate-pulse rounded-control bg-overlay" />
      <div className="h-112 motion-safe:animate-pulse rounded-surface bg-overlay" />
    </div>
  );
}
