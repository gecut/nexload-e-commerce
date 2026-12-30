import { BreadcrumbsSkeleton } from "@/shared/ui";

/** Mirrors an article: the path, the title and its lines beside the picture, then the text column. */
export function BlogPostSkeleton() {
  return (
    <div
      aria-busy="true"
      className="site-container page-loading-min-height pt-header-clear pb-section"
    >
      <span className="sr-only" role="status">
        در حال دریافت مقاله…
      </span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <BreadcrumbsSkeleton />
        <div className="gap-block grid py-9 md:grid-cols-[1.15fr_.75fr] md:items-center">
          <div>
            <div className="type-label bg-default/40 rounded-soft-sm h-lh w-32" />
            {/* A title takes two lines on a phone. */}
            <div className="type-page-title bg-default/60 rounded-soft-sm mt-4 w-4/5">
              <div className="h-lh" />
              <div className="h-lh md:hidden" />
            </div>
            <div className="type-body mt-5 grid max-w-3xl">
              <div className="flex h-lh items-center">
                <div className="bg-default/40 rounded-soft-sm h-5 w-full" />
              </div>
              <div className="flex h-lh items-center">
                <div className="bg-default/40 rounded-soft-sm h-5 w-2/3" />
              </div>
            </div>
          </div>
          <div className="rounded-surface bg-default/50 aspect-[4/3]" />
        </div>
        <div className="py-section mx-auto grid max-w-176 gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="bg-default/40 rounded-soft-sm h-5 last:w-1/2" />
          ))}
        </div>
      </div>
    </div>
  );
}
