import { ProgressiveBlur } from "@/shared/ui/progressive-blur";

export function ArticlesCarouselSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری مقاله‌ها"
      className="relative w-full overflow-hidden"
    >
      <ProgressiveBlur
        className="max-w-16 sm:max-w-24 md:max-w-36"
        position="sides"
        width="8%"
      />

      <div className="flex">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="me-5 w-[82vw] max-w-[82vw] shrink-0 sm:me-6 sm:w-86 md:me-7 md:w-94 lg:w-102 xl:w-108"
          >
            <div className="flex h-full flex-col">
              <div className="bg-surface-secondary aspect-16/10 w-full animate-pulse rounded-2xl" />
              <div className="flex flex-1 flex-col px-2 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="bg-surface-secondary h-6 w-20 animate-pulse rounded-full" />
                  <div className="bg-surface-secondary h-4 w-16 animate-pulse rounded-md" />
                </div>
                <div className="mt-4 space-y-2">
                  <div className="bg-surface-secondary h-5 w-full animate-pulse rounded-md" />
                  <div className="bg-surface-secondary h-5 w-2/3 animate-pulse rounded-md" />
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="bg-surface-secondary h-3.5 w-full animate-pulse rounded-md" />
                  <div className="bg-surface-secondary h-3.5 w-4/5 animate-pulse rounded-md" />
                </div>
                <div className="bg-surface-secondary mt-6 h-4 w-24 animate-pulse rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
