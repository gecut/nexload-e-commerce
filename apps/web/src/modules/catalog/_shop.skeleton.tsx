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
