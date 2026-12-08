/**
 * The wizard while the catalog loads: the step card with its step list, two model tiles and the
 * quantity field, and the estimator rows beside it from lg, so nothing jumps when it arrives.
 */
export function CustomOrderWizardSkeleton() {
  return (
    <div aria-busy="true" className="gap-block grid items-start motion-safe:animate-pulse lg:grid-cols-3" role="status">
      <span className="sr-only">در حال آماده‌سازی سفارش اختصاصی…</span>
      <div aria-hidden="true" className="bg-surface-secondary rounded-surface grid gap-8 p-6 sm:p-8 lg:col-span-2">
        <div className="rounded-soft-sm bg-surface h-6 w-3/4" />
        <div className="grid gap-3">
          <div className="rounded-soft-sm bg-surface h-7 w-44" />
          <div className="rounded-soft-sm bg-surface h-4 w-full max-w-md" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="bg-surface rounded-card aspect-square" />
          <div className="bg-surface rounded-card hidden aspect-square sm:block" />
        </div>
        <div className="grid gap-2">
          <div className="rounded-soft-sm bg-surface h-4 w-24" />
          <div className="rounded-soft bg-surface h-control sm:max-w-xs" />
        </div>
        <div className="rounded-soft bg-accent/30 h-control w-32" />
      </div>
      <div aria-hidden="true" className="bg-surface-secondary/60 rounded-surface hidden gap-3 p-6 lg:grid">
        <div className="rounded-soft-sm bg-surface h-7 w-32" />
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex justify-between gap-3">
            <div className="rounded-soft-sm bg-surface h-5 w-24" />
            <div className="rounded-soft-sm bg-surface h-5 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
