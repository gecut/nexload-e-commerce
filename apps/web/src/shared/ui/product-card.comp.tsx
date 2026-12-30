import { buttonVariants } from "@heroui/styles";

import type { PricedCard } from "@/shared/lib/client";

import { CardNewBadge } from "./_card-new-badge.comp.client";
import { CardStatusChip } from "./_card-status-chip.comp.client";
import { CardWishlist } from "./_card-wishlist.comp.client";
import { CardPrice } from "./card-price.comp.client";
import { CdnImage, type MediaLike } from "./cdn-image.comp.client";
import { IntentLink } from "./intent-link.comp.client";

export type ProductCardProduct = PricedCard & {
  createdAt: string;
  hoverImage: null | MediaLike;
  id: number | string;
  image: null | MediaLike;
  /** At least one variant can be bought now. */
  inStock: boolean;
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
    action: "bg-surface pointer-fine:group-hover:bg-accent pointer-fine:group-hover:text-accent-foreground",
    card: "bg-surface-secondary/40 pointer-fine:hover:bg-surface-secondary",
    frame: "bg-surface",
  },
  raised: {
    action: "bg-surface-secondary pointer-fine:group-hover:bg-accent pointer-fine:group-hover:text-accent-foreground",
    card: "bg-surface",
    frame: "bg-surface-secondary",
  },
} as const satisfies Record<CardSurface, { action: string; card: string; frame: string }>;

const sizes = "(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 22vw";

/**
 * A product in a grid or row, light on purpose: the photo, the name, one price and a «مشاهده محصول»
 * action. During a sale the normal price stands struck beside it and the photo carries the percent; a
 * sold-out product keeps its place with a faded photo and says so. Quantity tiers and the brand live on
 * the product page, not here. The title link stretches over the whole card, so the heart can be a real button inside it. Pointer hover
 * swaps to the second image when the product has one, and fills the action with the brand colour.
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
  const swaps = product.image !== null && product.hoverImage !== null;
  const tone = surfaceClasses[surface];
  // Prices only through the clock-aware client parts, so an open page changes them at the end of a sale.
  const pricing = { inStock: product.inStock, priceChange: product.priceChange, prices: product.prices };

  return (
    // The wrapper is the size container, so padding and radii follow the card's width wherever it sits.
    <div className="@container h-full">
      <article
        className={`group ${tone.card} card-fluid duration-base ease-standard relative flex h-full flex-col transition-colors`}
      >
        <div
          className={`${tone.frame} radius-inner relative aspect-square overflow-hidden`}
        >
          {/* The photos of a sold-out product fade; its labels and the heart above them do not. */}
          <div className={product.inStock ? "" : "opacity-50"}>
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
              // Not displayed at all where no pointer can hover, so a phone never downloads the second photo.
              <CdnImage
                alt=""
                className="object-cover"
                containerClassName="absolute inset-0 hidden opacity-0 pointer-fine:block transition-opacity duration-base ease-standard pointer-fine:group-hover:opacity-100"
                fill
                media={product.hoverImage}
                showSkeleton={false}
                sizes={sizes}
                variant="card"
              />
            ) : null}
          </div>
          <CardNewBadge createdAt={product.createdAt} />
          <CardStatusChip {...pricing} />
          <CardWishlist productId={product.id} productTitle={product.title} />
        </div>

        <div className="card-fluid-gap flex flex-1 flex-col gap-1">
          <Title className="type-body truncate leading-6">
            <IntentLink
              className="group-hover:text-accent duration-fast ease-standard after:radius-outer focus-visible:after:outline-accent transition-colors after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
              href={`/shop/${product.slug}`}
              idle="frame"
              // One line, cut with an ellipsis: the full name shows on hover and stays the link's accessible name.
              title={product.title}
            >
              {product.title}
            </IntentLink>
          </Title>

          <CardPrice {...pricing} quantity={quantity} />

          {/* The visible action. The title link already covers the whole card, so this is its look
              only: hidden from assistive technology, and every press lands on the title link. */}
          <div className="mt-auto pt-2">
            <span
              aria-hidden="true"
              className={buttonVariants({
                className: `${tone.action} duration-fast ease-standard w-full transition-colors`,
                size: "sm",
                variant: "secondary",
              })}
            >
              مشاهده محصول
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}
