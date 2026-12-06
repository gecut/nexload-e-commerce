/** Route-level loading skeleton; screen readers hear «در حال بارگذاری». */
export function RouteLoading() {
  return (
    <div aria-busy="true" className="site-container pb-section pt-header-clear" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-48 motion-safe:animate-pulse rounded-control bg-surface-secondary/60" />
        <div className="h-40 motion-safe:animate-pulse rounded-card bg-surface-secondary/40" />
        <div className="h-40 motion-safe:animate-pulse rounded-card bg-surface-secondary/40" />
      </div>
    </div>
  );
}
