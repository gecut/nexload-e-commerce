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
        <div className="bg-default/60 rounded-soft-sm h-5 w-48" />
        <div className="gap-block grid py-9 md:grid-cols-[1.15fr_.75fr] md:items-center">
          <div>
            <div className="bg-default/40 rounded-soft-sm h-4 w-32" />
            <div className="bg-default/60 rounded-soft-sm mt-4 h-10 w-4/5" />
            <div className="mt-5 grid max-w-3xl gap-2">
              <div className="bg-default/40 rounded-soft-sm h-5" />
              <div className="bg-default/40 rounded-soft-sm h-5 w-2/3" />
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
