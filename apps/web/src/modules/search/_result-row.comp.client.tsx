"use client";

import { ListBoxItem, Text } from "react-aria-components";

import type { PricedCard } from "@/shared/lib/client";

import { CardPrice, CdnImage, type MediaLike } from "@/shared/ui";

import { highlightParts } from "./_highlight.util";
import { optionClassName } from "./_option-look.constants";

export type SearchResultProduct = PricedCard & {
  id: number | string;
  image: MediaLike | null;
  inStock: boolean;
  slug: string;
  title: string;
};

export type SearchResultRowProps = {
  product: SearchResultProduct;
  /** The query the results belong to: its match is drawn semibold on the original title. */
  query: string;
};

/**
 * One product suggestion: an option of the suggestion list that links to the product page.
 * Colour: the title and the price in the page foreground, the price semibold as the row's one
 * figure, the toman sign and the struck price muted. The struck price stands under the price, so the title keeps its
 * room on a phone. A sold-out product stays in the list, faded and with its word. The thumbnail frame is a step darker than the active row
 * (surface-tertiary on surface-secondary), so it never melts into the row it sits on.
 * The active row swaps its background with no transition (see `optionClassName`): the list is
 * walked many times a day. Only the press scale animates.
 */
export function SearchResultRow({ product, query }: SearchResultRowProps) {
  return (
    <ListBoxItem
      className={`${optionClassName} min-h-14 gap-3 py-1 transition-transform duration-fast ease-standard motion-safe:data-pressed:scale-[0.98]`}
      href={`/shop/${product.slug}`}
      id={product.id}
      textValue={product.title}
    >
      <span className="bg-surface-tertiary relative size-12 shrink-0 overflow-hidden radius-nested">
        <CdnImage alt="" className={`object-cover ${product.inStock ? "" : "opacity-50"}`} fallbackType="product" fill media={product.image} sizes="48px" variant="thumbnail" />
      </span>
      {/* Label and description slots give the option its name (the title) and its price. */}
      <Text className="text-surface-foreground type-body min-w-0 flex-1 truncate" slot="label">
        {highlightParts(product.title, query).map((part, index) => (
          // Parts are positional slices of one title: the index is their identity.
          part.match ? <span key={index} className="font-semibold">{part.text}</span> : part.text
        ))}
      </Text>
      <Text className="text-surface-foreground grid shrink-0 justify-items-end" elementType="div" slot="description">
        <CardPrice className="w-min justify-end" inStock={product.inStock} priceChange={product.priceChange} prices={product.prices} quantity={1} />
        {product.inStock ? null : <span className="text-muted type-label">ناموجود</span>}
      </Text>
    </ListBoxItem>
  );
}
