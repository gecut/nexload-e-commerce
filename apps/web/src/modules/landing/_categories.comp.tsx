import { Star } from "@solar-icons/react-perf/category/like/Linear";
import Link from "next/link";

import { categoryTree } from "@/shared/lib";
import { CdnImage, SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

type CategoriesSectionProps = { categories: LandingData["categories"] };

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  if (categories.length === 0) return null;

  // Only the categories ticked «نمایش در صفحه اصلی» arrive here; each family reads in order,
  // the parent and then its children.
  const ordered = categoryTree(categories).flatMap(({ children, ...root }) => [root, ...children]);

  return (
    <section
      aria-labelledby="categories-heading"
      className="site-container py-section"
    >
      <SectionHeader id="categories-heading" title="دسته‌بندی‌های ما" />
      <ul className="mt-block grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {ordered.slice(0, 10).map((category) => (
          <li key={String(category.id)}>
            <Link
              className="group focus-visible:outline-accent rounded-card block focus-visible:outline-2 focus-visible:outline-offset-4"
              href={`/shop/c/${category.slug}`}
            >
              <div className="bg-surface-secondary rounded-card relative flex aspect-square items-center justify-center overflow-hidden">
                {category.image ? (
                  <CdnImage
                    alt={category.image.alt}
                    className="object-cover"
                    fallbackType="generic"
                    fill
                    media={category.image}
                    sizes="(max-width: 639px) 33vw, (max-width: 767px) 25vw, (max-width: 1023px) 17vw, 12vw"
                    variant="card"
                  />
                ) : (
                  <Star className="text-muted size-8" />
                )}
              </div>
              <h3 className="type-label group-hover:text-accent duration-fast mt-2 text-center font-semibold transition-colors">
                {category.title}
              </h3>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
