/** Mirrors the shop layout (breadcrumb, navy filter panel, toolbar, product cards) so loading shifts nothing. */
export function ShopPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصولات"
      className="site-container pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصولات…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="bg-default/60 rounded-soft-sm h-5 w-36" />

        <div className="mt-8 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="bg-accent rounded-surface hidden h-112 lg:block" />

          <div className="@container min-w-0">
            <div className="min-h-control flex items-center justify-between gap-3 pb-3">
              <div className="bg-default/60 rounded-soft-sm h-6 w-24" />
              <div className="bg-default/40 rounded-soft hidden h-9 w-96 lg:block" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-6 @xl:gap-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="@container">
                  <div className="card-fluid bg-surface-secondary/40">
                    <div className="bg-default/50 radius-inner aspect-square" />
                    <div className="card-fluid-gap grid gap-1">
                      <div className="bg-default/60 rounded-soft-sm h-6" />
                      <div className="bg-default/40 rounded-soft-sm h-6 w-2/3" />
                      <div className="pt-2">
                        <div className="bg-default/30 rounded-soft h-9" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
