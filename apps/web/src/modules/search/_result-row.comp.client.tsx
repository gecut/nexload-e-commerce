"use client";

import { ListBoxItem, Text } from "react-aria-components";

import { formatNumber } from "@/shared/lib";
import { CdnImage, type MediaLike, TomanIcon } from "@/shared/ui";

import { highlightParts } from "./_highlight.util";
import { optionClassName } from "./_option.constants";

export type SearchResultProduct = {
  id: number | string;
  image: MediaLike | null;
  minimumPrice: number;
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
 * figure, only the toman sign muted. The thumbnail frame is a step darker than the active row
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
        <CdnImage alt="" className="object-cover" fallbackType="product" fill media={product.image} sizes="48px" variant="thumbnail" />
      </span>
      {/* Label and description slots give the option its name (the title) and its price. */}
      <Text className="text-surface-foreground type-body min-w-0 flex-1 truncate" slot="label">
        {highlightParts(product.title, query).map((part, index) => (
          // Parts are positional slices of one title: the index is their identity.
          part.match ? <span key={index} className="font-semibold">{part.text}</span> : part.text
        ))}
      </Text>
      <Text className="text-surface-foreground type-caption inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums" slot="description">
        {formatNumber(product.minimumPrice)}
        <span className="sr-only">تومان</span>
        <TomanIcon className="text-muted size-4" />
      </Text>
    </ListBoxItem>
  );
}
