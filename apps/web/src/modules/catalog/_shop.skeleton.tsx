/** Mirrors the shop layout (breadcrumb, quantity ruler, labelled category tiles, filters, toolbar, two-to-four-column grid) so loading shifts nothing. */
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
        <div className="flex flex-col gap-8">
          <div className="bg-default/60 rounded-card h-5 w-36" />
          <div className="grid gap-2">
            <div className="bg-default/50 rounded-card h-4 w-52" />
            <div className="bg-default/40 rounded-surface h-24 w-full lg:w-104" />
          </div>
          <div className="grid gap-2">
            <div className="bg-default/50 rounded-card h-4 w-40" />
            <div className="flex gap-3 overflow-hidden py-1.5 sm:gap-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="grid w-24 shrink-0 gap-2 sm:w-28">
                  <div className="bg-default/40 rounded-card aspect-square" />
                  <div className="bg-default/40 rounded-card mx-auto h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <div className="hidden gap-4 lg:grid">
            <div className="bg-default/50 rounded-card h-6 w-20" />
            <div className="bg-default/30 rounded-card h-32" />
            <div className="bg-default/30 rounded-card h-40" />
          </div>

          <div className="@container min-w-0">
            <div className="min-h-control flex items-center justify-between gap-3 pb-3">
              <div className="bg-default/60 rounded-card h-6 w-20" />
              <div className="bg-default/40 rounded-soft hidden h-9 w-72 lg:block" />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-6 @xl:gap-x-6 @xl:gap-y-10 @2xl:grid-cols-3 @4xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index}>
                  <div className="bg-default/50 rounded-card aspect-square" />
                  <div className="bg-default/60 rounded-card mt-3 h-5" />
                  <div className="bg-default/40 rounded-card mt-2 h-5 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
