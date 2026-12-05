import { Star as StarIcon } from "@solar-icons/react-perf/category/like/Linear";
import Link from "next/link";

import { CdnImage } from "@/shared/ui/cdn-image";
import { SectionHeader } from "@/shared/ui/section-header";

import type { LandingData } from "./_types";

const categoryColors = ["bg-surface-secondary"] as const;

type CategoriesSectionProps = { categories: LandingData["categories"] };

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  if (categories.length === 0) return null;

  return (
    <section className="site-container">
      <SectionHeader title="انتخاب بر اساس سبک" />
      <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {categories.slice(0, 10).map((category, index) => (
          <Link
            key={String(category.id)}
            className={`group shadow-surface relative aspect-square overflow-hidden rounded-card p-4 ${categoryColors[index % categoryColors.length]}`}
            href={`/shop/c/${category.slug}`}
          >
            {category.image ? (
              <CdnImage
                allowRetry={false}
                alt={category.image.alt}
                className="object-contain p-7 transition-transform duration-base motion-safe:group-hover:scale-110"
                fallbackType="generic"
                fill
                media={category.image}
                sizes="(max-width: 767px) 50vw, 20vw"
                variant="card"
              />
            ) : (
              <StarIcon className="text-surface-foreground absolute top-1/2 inset-e-1/2 size-16 -translate-x-1/2 -translate-y-1/2" />
            )}
            <div className="from-surface/95 text-surface-foreground absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent px-5 pt-16 pb-5">
              <h3 className="font-semibold">{category.title}</h3>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
