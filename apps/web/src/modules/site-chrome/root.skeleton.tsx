export function RootSkeleton() {
  return (
    <div
      className="site-container page-loading-min-height space-y-block pt-header-clear"
      role="status"
    >
      <span className="sr-only">در حال بارگذاری…</span>
      <div className="rounded-card bg-overlay h-12 w-48 motion-safe:animate-pulse" />
      <div className="rounded-surface bg-overlay h-112 motion-safe:animate-pulse" />
    </div>
  );
}
