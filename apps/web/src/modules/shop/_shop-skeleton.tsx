export function ShopPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصولات"
      className="pt-24 pb-16 md:pt-28 md:pb-24"
    >
      <section className="site-container">
        <span className="sr-only" role="status">
          در حال دریافت محصولات…
        </span>
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="bg-default/60 mb-6 h-5 w-36 rounded" />

          <header className="grid items-end gap-5 pb-7 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8 lg:pb-10">
            <div className="min-w-0 grid gap-3">
              <div className="bg-default/80 h-9 w-52 rounded-xl" />
              <div className="bg-default/50 h-5 w-72 rounded-lg" />
            </div>
            <div className="bg-default/40 rounded-field h-10 w-full lg:ms-auto lg:max-w-md" />
          </header>

          <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8">
            <aside className="bg-surface hidden h-[38rem] rounded-2xl border p-5 lg:block">
              <div className="border-border/60 mb-5 flex items-center justify-between border-b pb-3.5">
                <div className="bg-default/70 h-5 w-16 rounded" />
              </div>
              <div className="grid gap-4">
                <div className="bg-default/40 h-10 rounded-xl" />
                <div className="bg-default/30 h-32 rounded-xl" />
                <div className="bg-default/30 h-24 rounded-xl" />
              </div>
            </aside>

            <section className="min-w-0">
              <div className="bg-surface mb-5 h-14 rounded-2xl border" />
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <div
                    key={index}
                    className="bg-surface rounded-3xl border p-4 sm:p-5"
                  >
                    <div className="bg-default/50 aspect-square rounded-2xl" />
                    <div className="bg-default/60 mt-5 h-12 rounded-xl" />
                    <div className="bg-default/40 mt-3 h-6 w-2/3 rounded-lg" />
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
      className="site-container pt-24 pb-20 md:pt-28 md:pb-28"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصول…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {/* Breadcrumb Skeleton */}
        <div className="bg-surface-secondary mb-6 h-5 w-52 rounded-xl" />

        {/* 12-Column Showcase */}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
          {/* Gallery Skeleton - 5 cols */}
          <div className="min-w-0 lg:col-span-5">
            <div className="bg-surface-secondary aspect-square w-full rounded-3xl border border-border/60" />
            <div className="mt-3 flex gap-2">
              <div className="bg-surface-secondary size-16 rounded-2xl sm:size-18" />
              <div className="bg-surface-secondary size-16 rounded-2xl sm:size-18" />
              <div className="bg-surface-secondary size-16 rounded-2xl sm:size-18" />
            </div>
          </div>

          {/* Identity & Purchase Panel Skeleton - 7 cols */}
          <div className="min-w-0 lg:col-span-7">
            <div className="mb-6 grid gap-3">
              <div className="flex gap-2">
                <div className="bg-surface-secondary h-6 w-20 rounded-full" />
                <div className="bg-surface-secondary h-6 w-28 rounded-full" />
              </div>
              <div className="bg-surface-secondary h-10 w-3/4 rounded-2xl" />
            </div>

            <div className="bg-surface rounded-3xl border border-border/70 p-6 grid gap-6">
              <div className="bg-surface-secondary h-12 rounded-2xl" />
              <div className="bg-surface-secondary h-16 rounded-2xl" />
              <div className="bg-surface-secondary h-24 rounded-2xl" />
              <div className="bg-surface-secondary h-12 rounded-2xl" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="bg-surface-secondary h-14 rounded-xl" />
              <div className="bg-surface-secondary h-14 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Tabs Skeleton */}
        <div className="mt-16 border-t border-border/60 pt-10">
          <div className="flex gap-3 mb-6">
            <div className="bg-surface-secondary h-10 w-36 rounded-xl" />
            <div className="bg-surface-secondary h-10 w-36 rounded-xl" />
            <div className="bg-surface-secondary h-10 w-36 rounded-xl" />
          </div>
          <div className="bg-surface-secondary h-44 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

