import { BreadcrumbsSkeleton } from "@/shared/ui";

export function ProductPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصول"
      className="site-container pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصول…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <BreadcrumbsSkeleton className="mb-6" />

        {/* The same 5/7 split and grey buy card as the page */}
        <div className="gap-block grid items-start lg:grid-cols-12">
          <div className="mx-auto w-full max-w-xl min-w-0 lg:col-span-5 lg:mx-0">
            <div className="bg-surface-secondary rounded-surface aspect-square" />
          </div>

          <div className="bg-surface-secondary rounded-surface grid min-w-0 gap-6 p-5 lg:col-span-7 lg:p-8">
            <div className="grid gap-2">
              <div className="type-section-title lg:type-page-title bg-surface rounded-card h-lh w-3/4" />
              <div className="type-caption bg-surface rounded-soft-sm h-lh w-32" />
            </div>
            <div className="flex gap-2">
              <div className="bg-surface min-h-control-sm w-28 rounded-full" />
              <div className="bg-surface min-h-control-sm w-28 rounded-full" />
            </div>
            <div className="grid gap-4">
              <div className="bg-surface rounded-card h-28" />
              <div className="bg-surface rounded-soft min-h-control-lg" />
            </div>
          </div>
        </div>

        {/* Description skeleton */}
        <div className="mt-section grid gap-3 lg:w-1/2">
          <div className="bg-surface-secondary rounded-soft h-7 w-32" />
          <div className="bg-surface-secondary rounded-card h-32" />
        </div>
      </div>
    </div>
  );
}
