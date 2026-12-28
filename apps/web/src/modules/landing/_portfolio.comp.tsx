import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { formatNumber, portfolioImages } from "@/shared/lib";
import { SectionHeader, StaticImage } from "@/shared/ui";

export function PortfolioSection() {
  return (
    <section
      aria-labelledby="portfolio-heading"
      className="site-container py-section scroll-mt-header"
      id="portfolio"
    >
      <SectionHeader
        actions={
          <Link
            className="text-accent min-h-control-sm inline-flex items-center gap-2 font-semibold"
            href="/portfolio"
          >
            همه نمونه‌کارها
            <ArrowLeft className="size-5" />
          </Link>
        }
        id="portfolio-heading"
        title="کلاه‌ها در قاب واقعی"
      />
      <div className="mt-block grid grid-cols-2 gap-4 md:grid-cols-4">
        {portfolioImages.slice(0, 8).map((src, index) => (
          <div
            key={src}
            className={`bg-overlay relative overflow-hidden rounded-card ${index === 0 || index === 5 ? "row-span-2 aspect-[3/5]" : "aspect-square"}`}
          >
            <StaticImage
              alt={`نمونه کلاه ${formatNumber(index + 1)}`}
              className="object-cover grayscale transition duration-slow hover:grayscale-0"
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
