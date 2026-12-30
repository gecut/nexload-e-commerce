import type { CSSProperties } from "react";

import { cn } from "@heroui/styles";
import Link from "next/link";

import { catalogResultsHref } from "@/shared/lib";
import {
  CdnImage,
  Marquee,
  ProgressiveBlur,
  SectionHeader,
} from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { BrandMotion } from "./_brand-motion.comp.client";
import { brandRow } from "./_brand-row.util";

type BrandsSectionProps = { brands: LandingData["brands"] };

type BrandCardProps = {
  brand: LandingData["brands"][number];
  /** A repeated card: a pointer can use it, but it is no second stop for the keyboard. */
  isCopy: boolean;
};

/** A row that stands still, for the keyboard or for reduced motion, starts and scrolls clear of the faded edges. */
const stillRowInset = cn(
  "scroll-px-20 sm:scroll-px-28 md:scroll-px-36",
  "has-focus-visible:ps-20 sm:has-focus-visible:ps-28 md:has-focus-visible:ps-36",
  "motion-reduce:ps-20 sm:motion-reduce:ps-28 md:motion-reduce:ps-36",
);

function BrandCard({ brand, isCopy }: BrandCardProps) {
  return (
    // Flat: the logo stands in space, with no card edge line around it (spec §1.3).
    <Link
      className="focus-visible:outline-accent rounded-card flex h-20 w-44 shrink-0 items-center justify-center p-4 focus-visible:outline-2 focus-visible:-outline-offset-2"
      href={catalogResultsHref({ brand: brand.slug })}
      prefetch={isCopy ? false : undefined}
      tabIndex={isCopy ? -1 : undefined}
    >
      <span className="sr-only">محصولات {brand.title}</span>
      <span aria-hidden="true" className="block h-10 w-full">
        <CdnImage
          alt=""
          className="object-contain"
          fallback={
            <span className="type-label text-muted flex size-full items-center justify-center text-center font-semibold">
              <span className="line-clamp-2">{brand.title}</span>
            </span>
          }
          fill
          media={brand.logo}
          showSkeleton={false}
          sizes="144px"
          variant="card"
        />
      </span>
    </Link>
  );
}

/** The shop's own brands with a logo, as two rows that drift against each other; each logo opens the shop with that brand. */
export function BrandsSection({ brands }: BrandsSectionProps) {
  const { durationSeconds, repeat } = brandRow(brands.length);
  const rowProps = {
    className: cn("py-1.5 [--gap:1.25rem]", stillRowInset),
    dir: "ltr",
    pauseOnHover: true,
    repeat,
    style: { "--duration": `${durationSeconds}s` } as CSSProperties,
  };

  return (
    <section
      aria-labelledby="brands-heading"
      className="space-y-block py-section scroll-mt-header overflow-hidden"
      id="brands"
    >
      <div className="site-container">
        <SectionHeader
          description="روی نشان هر برند بزنید تا محصولاتش را ببینید."
          id="brands-heading"
          title="برندهای فروشگاه"
        />
      </div>

      <BrandMotion>
        <div className="relative isolate flex flex-col gap-3.5 overflow-hidden">
          <ProgressiveBlur
            className="max-w-20 sm:max-w-28 md:max-w-36"
            position="sides"
            width="20%"
          />
          <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 inset-e-0 z-10 w-20 bg-gradient-to-r to-transparent sm:w-28 md:w-36" />
          <div className="from-background via-background/60 pointer-events-none absolute inset-y-0 inset-s-0 z-10 w-20 bg-gradient-to-l to-transparent sm:w-28 md:w-36" />

          <Marquee {...rowProps}>
            {(isCopy) =>
              brands.map((brand) => (
                <BrandCard key={brand.id} brand={brand} isCopy={isCopy} />
              ))
            }
          </Marquee>

          {/* The same brands backwards: only decoration, so nothing here is read out or reached by the keyboard. */}
          <div aria-hidden="true">
            <Marquee {...rowProps} reverse>
              {() =>
                brands
                  .toReversed()
                  .map((brand) => <BrandCard key={brand.id} brand={brand} isCopy />)
              }
            </Marquee>
          </div>
        </div>
      </BrandMotion>
    </section>
  );
}
