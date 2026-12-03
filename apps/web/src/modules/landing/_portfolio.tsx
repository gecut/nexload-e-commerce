import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { portfolioImages } from "@/shared/config/site";
import { formatNumber } from "@/shared/lib/format";
import { StaticImage as Image } from "@/shared/ui/static-image";

export function PortfolioSection() {
  return (
    <section className="site-container">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-3xl font-black md:text-5xl">
          کلاه‌ها در قاب واقعی
        </h2>
        <Link
          className="text-accent inline-flex items-center gap-2 font-black"
          href="/portfolio"
        >
          همه نمونه‌کارها
          <ArrowLeftIcon className="size-5" />
        </Link>
      </div>
      <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-4">
        {portfolioImages.slice(0, 8).map((src, index) => (
          <div
            key={src}
            className={`bg-overlay relative overflow-hidden rounded-2xl ${index === 0 || index === 5 ? "row-span-2 aspect-[3/5]" : "aspect-square"}`}
          >
            <Image
              alt={`نمونه کلاه ${formatNumber(index + 1)}`}
              className="object-cover grayscale transition duration-500 hover:grayscale-0"
              fill
              sizes="(max-width: 767px) 50vw, 25vw"
              src={src}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
