/** Route-level loading skeleton; screen readers hear «در حال بارگذاری». */
export function RouteLoading() {
  return (
    <div
      aria-busy="true"
      className="site-container page-loading-min-height pb-section pt-header-clear"
      role="status"
    >
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="rounded-card bg-surface-secondary/60 h-8 w-48 motion-safe:animate-pulse" />
        <div className="rounded-card bg-surface-secondary/40 h-40 motion-safe:animate-pulse" />
        <div className="rounded-card bg-surface-secondary/40 h-40 motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
