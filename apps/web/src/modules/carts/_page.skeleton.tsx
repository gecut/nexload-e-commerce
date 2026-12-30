import { CartTitle } from "./_title.comp";

/** Mirrors the cart (title, lines, summary). It stands from the click until the cart is there, so nothing changes in between. */
export function CartPageSkeleton() {
  return (
    <div aria-busy="true" className="page-loading-min-height pt-header-clear pb-section">
      <div className="site-container">
        <span className="sr-only" role="status">
          در حال دریافت سبد خرید…
        </span>
        <header className="mb-8 grid gap-1">
          <CartTitle />
          <div aria-hidden="true" className="min-h-control-sm flex items-center motion-safe:animate-pulse">
            <div className="bg-default/40 rounded-soft-sm h-5 w-40" />
          </div>
        </header>
        <div aria-hidden="true" className="gap-block grid items-start motion-safe:animate-pulse lg:grid-cols-12">
          <div className="grid gap-8 lg:col-span-8">
            {[0, 1].map((index) => (
              <div key={index} className="grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-3 sm:grid-cols-[7rem_1fr] sm:gap-x-5">
                <div className="bg-default/50 rounded-card aspect-square sm:row-span-2" />
                <div className="type-caption grid content-start gap-1">
                  <div className="min-h-control-sm flex items-center">
                    <div className="bg-default/60 rounded-soft-sm h-6 w-3/4" />
                  </div>
                  <div className="bg-default/40 rounded-soft-sm h-lh w-1/2" />
                  <div className="bg-default/40 rounded-soft-sm h-lh w-1/3" />
                </div>
                <div className="bg-default/40 rounded-soft min-h-control-lg col-span-2 w-36 sm:col-span-1 sm:col-start-2" />
              </div>
            ))}
          </div>
          <div className="bg-surface-secondary/60 rounded-surface h-96 lg:col-span-4" />
        </div>
      </div>
    </div>
  );
}
