export function ShopPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصولات"
      className="site-container pt-28 pb-16"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصولات…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="bg-default mb-6 h-5 w-36 rounded" />
        <div className="mb-8 grid gap-4 lg:grid-cols-[1fr_24rem]">
          <div className="grid gap-3">
            <div className="bg-default h-9 w-48 rounded" />
            <div className="bg-default h-5 w-3/4 rounded" />
          </div>
          <div className="rounded-field bg-default h-12 self-end" />
        </div>
        <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="bg-surface hidden h-[32rem] rounded-2xl lg:block" />
          <div className="min-w-0">
            <div className="bg-surface mb-5 h-16 border-y" />
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="bg-surface rounded-3xl border p-4 sm:p-5"
                >
                  <div className="bg-default aspect-square rounded-2xl" />
                  <div className="bg-default mt-5 h-14 rounded" />
                  <div className="bg-default mt-5 h-14 w-2/3 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال دریافت محصول"
      className="site-container pt-28 pb-16"
    >
      <span className="sr-only" role="status">
        در حال دریافت محصول…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="bg-default mb-6 h-5 w-48 rounded" />
        <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-x-12">
          <div className="bg-default h-20 rounded lg:col-start-2" />
          <div className="bg-surface aspect-square rounded-2xl lg:col-start-1 lg:row-span-2 lg:row-start-1" />
          <div className="bg-surface grid gap-5 rounded-2xl border p-5 lg:col-start-2">
            <div className="bg-default h-14 rounded" />
            <div className="bg-default h-24 rounded" />
            <div className="bg-default h-36 rounded" />
            <div className="bg-default h-14 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
