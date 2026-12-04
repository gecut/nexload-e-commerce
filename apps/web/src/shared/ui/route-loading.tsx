/** Route-level loading skeleton; screen readers hear «در حال بارگذاری». */
export function RouteLoading() {
  return (
    <div aria-busy="true" className="site-container pb-20 pt-28 md:pt-32" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-secondary/60" />
        <div className="h-40 animate-pulse rounded-2xl bg-surface-secondary/40" />
        <div className="h-40 animate-pulse rounded-2xl bg-surface-secondary/40" />
      </div>
    </div>
  );
}
