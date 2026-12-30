import { BRAND_NAME } from "@/shared/lib";
import { Breadcrumbs } from "@/shared/ui";

/** Mirrors the magazine index: what is known of every view stands as text, the rest as the shapes of its cards. */
export function BlogListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="site-container page-loading-min-height pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت مقاله‌ها…
      </span>
      <header className="flex flex-col gap-6">
        <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "مجله" }]} />
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="type-page-title font-semibold text-balance">
              مجله {BRAND_NAME}
            </p>
            <p className="type-body text-muted mt-2 max-w-xl text-pretty">
              راهنمای انتخاب، نکته‌های نگهداری و تازه‌های فروشگاه.
            </p>
          </div>
          <div
            aria-hidden="true"
            className="bg-surface-secondary rounded-soft min-h-control-sm md:w-80 md:shrink-0"
          />
        </div>
        {/* The topics and, below, the count. */}
        <div aria-hidden="true" className="motion-safe:animate-pulse">
          <div className="type-caption bg-default/40 rounded-soft-sm mb-2 h-lh w-40" />
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="bg-surface-secondary rounded-soft min-h-control-sm w-20" />
            ))}
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="type-body mt-8 pb-6 motion-safe:animate-pulse">
        <div className="bg-default/40 rounded-soft-sm h-lh w-32" />
      </div>
      <div
        aria-hidden="true"
        className="grid gap-4 motion-safe:animate-pulse md:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="@container">
            <div className="card-fluid bg-surface-secondary/40">
              <div className="bg-default/50 radius-inner aspect-16/10" />
              <div className="card-fluid-gap grid gap-2">
                <div className="bg-default/40 rounded-soft-sm h-4 w-1/3" />
                <div className="bg-default/60 rounded-soft-sm h-6" />
                <div className="bg-default/40 rounded-soft-sm h-4 w-4/5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
