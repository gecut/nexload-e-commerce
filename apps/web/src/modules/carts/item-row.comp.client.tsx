"use client";

import { cn } from "@heroui/styles";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";
import {
  CdnImage,
  CodeText,
  QuantityStepper,
  StatusRegion,
  TextButton,
  TomanIcon,
} from "@/shared/ui";

import type { CartItemData } from "./cart.provider.client";

import { lineDiscountText } from "./_line-discount.util";
import { nextTierHint } from "./_next-tier.util";

export type CartItemRowProps = {
  /** The last failed change of this line, shown under it. */
  error?: string | null;
  isPending: boolean;
  item: CartItemData;
  onRemoveItem: (
    itemId: CartItemData["id"],
    variantId?: CartItemData["variant"]["id"],
  ) => void;
  onUpdateQuantity: (
    variantId: CartItemData["variant"]["id"],
    quantity: number,
    itemId?: CartItemData["id"],
  ) => void;
};

/**
 * One cart line, flat: no card, the photo on a soft square, the facts beside it, and the quantity
 * with the line total under them. When a quantity break is ahead, one tinted line names it and
 * offers to reach it in one press: on this store the next tier is the cart's strongest lever.
 */
export function CartItemRow({
  error = null,
  isPending,
  item,
  onRemoveItem,
  onUpdateQuantity,
}: CartItemRowProps) {
  const hint = nextTierHint(item);
  const discountText = lineDiscountText(item);
  const isDiscounted = item.baseUnitPrice > item.unitPrice;
  const productHref = `/shop/${item.product.slug}`;

  return (
    <article
      aria-busy={isPending}
      className={cn(
        "duration-fast ease-standard grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-3 transition-opacity sm:grid-cols-[7rem_1fr] sm:gap-x-5",
        isPending && "pointer-events-none opacity-60",
      )}
    >
      <Link
        className="bg-surface-secondary group rounded-card relative block aspect-square overflow-hidden sm:row-span-2"
        href={productHref}
        tabIndex={-1}
      >
        <CdnImage
          alt={item.product.image?.alt ?? item.product.title}
          className="duration-base ease-standard object-cover transition-transform motion-safe:pointer-fine:group-hover:scale-105"
          fallbackType="product"
          fill
          media={item.product.image}
          sizes="(min-width: 640px) 112px, 88px"
          variant="thumbnail"
        />
      </Link>

      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            className="type-body text-foreground pointer-fine:hover:text-accent min-h-control-sm duration-fast ease-standard flex min-w-0 items-center font-semibold transition-colors"
            href={productHref}
          >
            <span className="line-clamp-1">{item.product.title}</span>
          </Link>
          <TextButton
            aria-label={`حذف ${item.product.title} از سبد`}
            className="text-muted pointer-fine:hover:text-danger size-control-sm rounded-soft duration-fast ease-standard grid shrink-0 cursor-pointer place-items-center transition-colors"
            isDisabled={isPending}
            onPress={() => onRemoveItem(item.id, item.variant.id)}
            type="button"
          >
            <TrashBinTrash aria-hidden="true" className="size-4.5" />
          </TextButton>
        </div>

        <p className="type-caption text-muted flex min-w-0 flex-wrap items-center gap-x-1.5">
          <span>{item.variant.title}</span>
          {item.variant.sku ? (
            <>
              <span aria-hidden="true">·</span>
              <bdi className="whitespace-nowrap" dir="ltr">
                <CodeText>{item.variant.sku}</CodeText>
              </bdi>
            </>
          ) : null}
        </p>

        <p className="type-caption flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-foreground tabular-nums">
            {formatNumber(item.unitPrice)}{" "}
            <span className="text-muted">هر عدد</span>
          </span>
          {isDiscounted ? (
            <>
              <del className="text-muted tabular-nums">
                <span className="sr-only">قیمت پیش از تخفیف </span>
                {formatNumber(item.baseUnitPrice)}
              </del>
              {discountText ? (
                // A sale is a moment and takes the event colour; a quantity price stays in the brand colour, as on the product page.
                <span
                  className={cn(
                    "font-semibold",
                    item.pricingSource === "sale" ? "text-event-soft-foreground" : "text-accent",
                  )}
                >
                  {discountText}
                </span>
              ) : null}
            </>
          ) : null}
        </p>
      </div>

      {/* The line's error sits under its stepper, inside one block, so an empty live region adds no gap. */}
      <div className="col-span-2 grid gap-2 sm:col-span-1 sm:col-start-2">
        <div className="flex items-center justify-between gap-3">
          <QuantityStepper
            isDisabled={isPending}
            label={`تعداد ${item.product.title}`}
            onChange={(next) =>
              onUpdateQuantity(item.variant.id, next, item.id)
            }
            onRemove={() => onRemoveItem(item.id, item.variant.id)}
            value={item.quantity}
          />
          <p className="type-body text-foreground inline-flex items-center gap-1 font-semibold tabular-nums">
            <span className="sr-only">جمع این کالا: </span>
            {formatNumber(item.lineTotal)}
            <TomanIcon aria-label="تومان" className="text-muted size-4" />
          </p>
        </div>
        <StatusRegion
          message={error ? { text: error, tone: "danger" } : null}
        />
      </div>

      {hint ? (
        <div className="bg-accent/10 type-caption rounded-soft col-span-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1.5 sm:col-span-1 sm:col-start-2">
          <p className="text-foreground">
            {formatNumber(hint.missingQuantity)} عدد دیگر تا{" "}
            <span className="text-accent font-semibold">
              تخفیف {formatNumber(hint.discountPercent)}٪
              {hint.isFromNormalPrice ? " از قیمت اصلی" : ""}
            </span>
          </p>
          <TextButton
            className="text-accent min-h-control-sm inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold"
            isDisabled={isPending}
            onPress={() =>
              onUpdateQuantity(item.variant.id, hint.targetQuantity, item.id)
            }
            type="button"
          >
            رساندن به {formatNumber(hint.targetQuantity)} عدد
            <ArrowLeft aria-hidden="true" className="size-4" />
          </TextButton>
        </div>
      ) : null}
    </article>
  );
}
