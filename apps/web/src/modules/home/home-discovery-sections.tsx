import Image from "next/image";
import Link from "next/link";

import { portfolioImages } from "@/shared/config/site";
import { ArrowLeftIcon, StarIcon } from "@/shared/ui/icons";

import type { HomeLandingData } from "./home-types";

const categoryColors = ["bg-category-1", "bg-category-2", "bg-category-3", "bg-category-4", "bg-category-5"] as const;

type HomeDiscoverySectionsProps = {
  categories: HomeLandingData["categories"]
};

export function HomeDiscoverySections({ categories }: HomeDiscoverySectionsProps) {
  return (
    <>
      <CategoriesSection categories={categories} />
      <PortfolioSection />
    </>
  );
}

function CategoriesSection({ categories }: HomeDiscoverySectionsProps) {
  if (categories.length === 0) return null;

  return (
    <section className="site-container mb-28">
      <h2 className="text-3xl font-black md:text-5xl">انتخاب بر اساس سبک</h2>
      <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {categories.slice(0, 10).map((category, index) => (
          <Link key={String(category.id)} className={`group relative aspect-square overflow-hidden rounded-3xl p-4 shadow-surface ${categoryColors[index % categoryColors.length]}`} href={`/shop/c/${category.slug}`}>
            {category.image ? <Image alt={category.image.alt} className="object-contain p-7 transition-transform duration-300 motion-safe:group-hover:scale-110" fill sizes="(max-width: 767px) 50vw, 20vw" src={category.image.url} /> : <StarIcon className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 text-background/25" />}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/65 to-transparent px-5 pb-5 pt-16 text-background"><h3 className="font-black">{category.title}</h3></div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function PortfolioSection() {
  return (
    <section className="site-container mb-28">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-3xl font-black md:text-5xl">کلاه‌ها در قاب واقعی</h2>
        <Link className="inline-flex items-center gap-2 font-black text-accent" href="/portfolio">همه نمونه‌کارها<ArrowLeftIcon className="size-5" /></Link>
      </div>
      <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-4">
        {portfolioImages.slice(0, 8).map((src, index) => (
          <div key={src} className={`relative overflow-hidden rounded-2xl bg-overlay ${index === 0 || index === 5 ? "row-span-2 aspect-[3/5]" : "aspect-square"}`}>
            <Image alt={`نمونه کلاه ${(index + 1).toLocaleString("fa-IR")}`} className="object-cover grayscale transition duration-500 hover:grayscale-0" fill sizes="(max-width: 767px) 50vw, 25vw" src={src} />
          </div>
        ))}
      </div>
    </section>
  );
}
