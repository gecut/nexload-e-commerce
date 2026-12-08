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
        {/* Breadcrumb Skeleton */}
        <div className="bg-surface-secondary rounded-card mb-6 h-5 w-52" />

        {/* 12-Column Showcase: the same 6/6 split as the page */}
        <div className="gap-block grid items-start lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <div className="bg-surface-secondary rounded-surface aspect-square" />
          </div>

          <div className="grid min-w-0 gap-6 lg:col-span-6">
            <div className="grid gap-2">
              <div className="bg-surface-secondary rounded-card h-10 w-3/4" />
              <div className="bg-surface-secondary rounded-soft-sm h-4 w-32" />
            </div>
            <div className="bg-surface-secondary rounded-soft h-12 w-48" />
            <div className="flex gap-2">
              <div className="bg-surface-secondary h-9 w-28 rounded-full" />
              <div className="bg-surface-secondary h-9 w-28 rounded-full" />
            </div>
            <div className="bg-surface-secondary rounded-card h-16" />
            <div className="bg-surface-secondary rounded-soft h-13" />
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
