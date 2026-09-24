import { ProgressiveBlur } from "@/shared/ui/progressive-blur";

export function ProductsCarouselSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری محصولات منتخب"
      className="relative w-full overflow-hidden"
    >
      <ProgressiveBlur
        className="max-w-16 sm:max-w-24 md:max-w-36"
        position="sides"
        width="8%"
      />

      <div className="flex">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="me-4 w-[74vw] max-w-[74vw] shrink-0 sm:me-5 sm:w-[17.5rem] md:me-6 md:w-[19.5rem] lg:w-[21rem] xl:w-[22rem]"
          >
            <div className="bg-surface shadow-surface/5 flex h-full flex-col rounded-3xl border border-foreground/5 p-4">
              <div className="bg-surface-secondary relative aspect-square w-full animate-pulse rounded-2xl" />
              <div className="mt-5 space-y-2.5">
                <div className="bg-surface-secondary h-4 w-3/4 animate-pulse rounded-md" />
                <div className="bg-surface-secondary h-4 w-1/2 animate-pulse rounded-md" />
              </div>
              <div className="mt-6 flex items-end justify-between pt-4">
                <div className="bg-surface-secondary h-4 w-1/3 animate-pulse rounded-md" />
                <div className="bg-surface-secondary size-12 animate-pulse rounded-2xl sm:size-14" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
