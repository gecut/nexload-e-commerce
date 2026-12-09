/**
 * The wizard while the catalog loads: the stepper bars, the heading, the model tiles and the
 * quantity field on the open page, and the estimator rows beside it from lg, so nothing jumps when it arrives.
 */
export function CustomOrderWizardSkeleton() {
  return (
    <div aria-busy="true" className="gap-block grid items-start motion-safe:animate-pulse lg:grid-cols-3" role="status">
      <span className="sr-only">در حال آماده‌سازی سفارش اختصاصی…</span>
      <div aria-hidden="true" className="grid gap-8 lg:col-span-2">
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className={`h-1 rounded-full ${index === 0 ? "bg-accent/30" : "bg-surface-secondary"}`} />
          ))}
        </div>
        <div className="rounded-soft-sm bg-surface-secondary h-7 w-44" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="bg-surface-secondary rounded-card aspect-[4/3]" />
          <div className="bg-surface-secondary rounded-card aspect-[4/3]" />
          <div className="bg-surface-secondary rounded-card hidden aspect-[4/3] sm:block" />
        </div>
        <div className="grid gap-2">
          <div className="rounded-soft-sm bg-surface-secondary h-4 w-24" />
          <div className="rounded-soft bg-surface-secondary h-control sm:max-w-xs" />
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
