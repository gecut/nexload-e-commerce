export function ShopPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصولات"
      className="pt-header-clear pb-section"
    >
      <section className="site-container">
        <span className="sr-only" role="status">
          در حال دریافت محصولات…
        </span>
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="bg-default/60 mb-6 h-5 w-36 rounded" />

          <header className="grid items-end gap-block pb-7 lg:grid-cols-[20rem_minmax(0,1fr)] lg:pb-10">
            <div className="min-w-0 grid gap-3">
              <div className="bg-default/80 h-9 w-52 rounded-control" />
              <div className="bg-default/50 h-5 w-72 rounded-control" />
            </div>
            <div className="bg-default/40 rounded-field h-10 w-full lg:ms-auto lg:max-w-md" />
          </header>

          <div className="grid items-start gap-block lg:grid-cols-[20rem_minmax(0,1fr)]">
            <aside className="bg-surface hidden h-152 rounded-card border p-5 lg:block">
              <div className="border-border/60 mb-5 flex items-center justify-between border-b pb-3.5">
                <div className="bg-default/70 h-5 w-16 rounded" />
              </div>
              <div className="grid gap-4">
                <div className="bg-default/40 h-10 rounded-control" />
                <div className="bg-default/30 h-32 rounded-card" />
                <div className="bg-default/30 h-24 rounded-card" />
              </div>
            </aside>

            <section className="min-w-0">
              <div className="bg-surface mb-5 h-14 rounded-control border" />
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <div
                    key={index}
                    className="bg-surface rounded-card border p-4 sm:p-5"
                  >
                    <div className="bg-default/50 aspect-square rounded-card" />
                    <div className="bg-default/60 mt-5 h-12 rounded-control" />
                    <div className="bg-default/40 mt-3 h-6 w-2/3 rounded-control" />
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}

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
        <div className="bg-surface-secondary mb-6 h-5 w-52 rounded-control" />

        {/* 12-Column Showcase */}
        <div className="grid items-start gap-block lg:grid-cols-12">
          {/* Gallery Skeleton - 5 cols */}
          <div className="min-w-0 lg:col-span-5">
            <div className="bg-surface-secondary aspect-square w-full rounded-surface border border-border/60" />
            <div className="mt-3 flex gap-2">
              <div className="bg-surface-secondary size-16 rounded-card sm:size-18" />
              <div className="bg-surface-secondary size-16 rounded-card sm:size-18" />
              <div className="bg-surface-secondary size-16 rounded-card sm:size-18" />
            </div>
          </div>

          {/* Identity & Purchase Panel Skeleton - 7 cols */}
          <div className="min-w-0 lg:col-span-7">
            <div className="mb-6 grid gap-3">
              <div className="flex gap-2">
                <div className="bg-surface-secondary h-6 w-20 rounded-full" />
                <div className="bg-surface-secondary h-6 w-28 rounded-full" />
              </div>
              <div className="bg-surface-secondary h-10 w-3/4 rounded-control" />
            </div>

            <div className="bg-surface rounded-card border border-border/70 p-6 grid gap-6">
              <div className="bg-surface-secondary h-12 rounded-control" />
              <div className="bg-surface-secondary h-16 rounded-card" />
              <div className="bg-surface-secondary h-24 rounded-card" />
              <div className="bg-surface-secondary h-12 rounded-control" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="bg-surface-secondary h-14 rounded-control" />
              <div className="bg-surface-secondary h-14 rounded-control" />
            </div>
          </div>
        </div>

        {/* Tabs Skeleton */}
        <div className="mt-16 border-t border-border/60 pt-10">
          <div className="flex gap-3 mb-6">
            <div className="bg-surface-secondary h-10 w-36 rounded-control" />
            <div className="bg-surface-secondary h-10 w-36 rounded-control" />
            <div className="bg-surface-secondary h-10 w-36 rounded-control" />
          </div>
          <div className="bg-surface-secondary h-44 rounded-surface" />
        </div>
      </div>
    </div>
  );
}

