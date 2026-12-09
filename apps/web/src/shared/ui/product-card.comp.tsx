import { ArrowLeftUp } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";

import { CardNewBadge } from "./_card-new-badge.comp.client";
import { cardPrice, type CardQuantityPrice } from "./_card-price.util";
import { CardWishlist } from "./_card-wishlist.comp.client";
import { CdnImage, type MediaLike } from "./cdn-image.comp.client";
import { TomanIcon } from "./toman-icon.comp";

export type ProductCardProduct = {
  createdAt: string;
  hoverImage: null | MediaLike;
  id: number | string;
  image: null | MediaLike;
  maximumPrice: number;
  minimumPrice: number;
  quantityPrices: readonly CardQuantityPrice[];
  slug: string;
  title: string;
};

export type ProductCardProps = {
  /** Fetch the photo with high priority: only for cards in the first viewport, where one is the LCP. */
  imagePreload?: boolean;
  product: ProductCardProduct;
  /** The units the visitor plans to buy: the card shows the unit price that quantity reaches. */
  quantity?: number;
  /** `muted` on the white page; `raised` (an opaque white card) on a coloured band, where a faint fill would turn into a tint of the band. */
  surface?: CardSurface;
  titleAs?: "h2" | "h3";
};

type CardSurface = "muted" | "raised";

const surfaceClasses = {
  muted: {
    card: "bg-surface-secondary/40 pointer-fine:hover:bg-surface-secondary",
    frame: "bg-surface",
  },
  raised: {
    card: "bg-surface",
    frame: "bg-surface-secondary",
  },
} as const satisfies Record<CardSurface, { card: string; frame: string }>;

const sizes = "(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 22vw";

/**
 * A product in a grid or row. The title link stretches over the whole card, so the heart can be a
 * real button inside it. Pointer hover swaps to the second image when the product has one.
 *
 * Flat, with a minimal surface: a faint fill (surface-secondary at 40%) and no edge line, so a grid
 * of cards reads as equal cells even when titles or prices differ. Padding and radii come from the
 * card's own width (`card-fluid`): compact in a dense grid, up to 1.25rem padding and a 20px photo
 * corner in a wide slot; pointer hover deepens the fill a step.
 * The `raised` surface swaps to an opaque white card with a tinted photo frame.
 */
export function ProductCard({
  imagePreload = false,
  product,
  quantity = 1,
  surface = "muted",
  titleAs: Title = "h2",
}: ProductCardProps) {
  const price = cardPrice(product, quantity);
  const swaps = product.image !== null && product.hoverImage !== null;
  const tone = surfaceClasses[surface];

  return (
    // The wrapper is the size container, so padding and radii follow the card's width wherever it sits.
    <div className="@container h-full">
      <article
        className={`group ${tone.card} card-fluid duration-base ease-standard relative flex h-full flex-col transition-colors`}
      >
        <div
          className={`${tone.frame} radius-inner relative aspect-square overflow-hidden`}
        >
          <CdnImage
            alt={product.image?.alt ?? product.title}
            className="object-cover"
            containerClassName={`absolute inset-0 transition-opacity duration-base ease-standard ${swaps ? "pointer-fine:group-hover:opacity-0" : ""}`}
            fallbackType="product"
            fill
            media={product.image}
            preload={imagePreload}
            sizes={sizes}
            variant="card"
          />
          {swaps ? (
            <CdnImage
              alt=""
              className="object-cover"
              containerClassName="absolute inset-0 opacity-0 transition-opacity duration-base ease-standard pointer-fine:group-hover:opacity-100"
              fill
              media={product.hoverImage}
              showSkeleton={false}
              sizes={sizes}
              variant="card"
            />
          ) : null}
          <CardNewBadge createdAt={product.createdAt} />
          <CardWishlist productId={product.id} productTitle={product.title} />
        </div>

        <div className="card-fluid-gap flex flex-1 flex-col">
          <Title className="type-body truncate leading-6">
            <Link
              className="group-hover:text-accent duration-fast ease-standard after:radius-outer focus-visible:after:outline-accent transition-colors after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
              href={`/shop/${product.slug}`}
              // One line, cut with an ellipsis: the full name shows on hover and stays the link's accessible name.
              title={product.title}
            >
              {product.title}
            </Link>
          </Title>

          <div className="mt-auto pt-2">
            <div className="flex items-center gap-2">
              <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <span className="inline-flex items-center gap-1">
                  {price.prefix ? (
                    <span className="text-muted type-caption">
                      {price.prefix}
                    </span>
                  ) : null}
                  <span className="type-section-title leading-8 font-semibold">
                    {formatNumber(price.amount)}
                  </span>
                  <span className="sr-only">تومان</span>
                  <TomanIcon className="text-muted size-4" />
                </span>
                {price.baseAmount === null ? null : (
                  <s className="text-muted type-caption">
                    <span className="sr-only">قیمت تکی </span>
                    {formatNumber(price.baseAmount)}
                  </s>
                )}
              </p>
              {/* A quiet "view" cue, decorative: the title link already covers the card. Low contrast at rest; it wakes on card hover. */}
              <span
                aria-hidden="true"
                className={`${tone.frame} text-muted pointer-fine:group-hover:text-accent duration-fast ease-standard rounded-soft-sm grid size-8 shrink-0 place-items-center transition-colors @3xs:size-9`}
              >
                <ArrowLeftUp className="duration-fast ease-standard size-4 transition-transform @3xs:size-5 motion-safe:pointer-fine:group-hover:-translate-x-0.5 motion-safe:pointer-fine:group-hover:-translate-y-0.5" />
              </span>
            </div>
            {price.tier ? (
              <p className="text-muted type-caption">
                هر عدد، از {formatNumber(price.tier.minimumQuantity)} عدد به
                بالا
              </p>
            ) : price.nextTier ? (
              <p className="text-muted type-caption">
                از {formatNumber(price.nextTier.minimumQuantity)} عدد:{" "}
                {formatNumber(price.nextTier.unitPrice)} تومان
              </p>
            ) : null}
          </div>
        </div>
      </article>
    </div>
  );
}
