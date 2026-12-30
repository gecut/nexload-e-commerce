/** A page of the account while its data loads, inside the frame of the account. */
export function AccountContentSkeleton() {
  return (
    <div aria-busy="true" className="page-loading-min-height" role="status">
      <span className="sr-only">در حال بارگذاری</span>
      <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
        <div className="rounded-card bg-surface-secondary/60 h-8 w-48" />
        <div className="rounded-card bg-surface-secondary/40 h-40" />
        <div className="rounded-card bg-surface-secondary/40 h-40" />
      </div>
    </div>
  );
}
