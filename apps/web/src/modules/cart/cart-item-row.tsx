"use client";

import { Card, Chip, ProgressBar } from "@heroui/react";
import { cn } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import {
  MinusCircle as MinusIcon,
  AddCircle as PlusIcon,
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatMoney, formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";

import type { CartItemData } from "./cart-provider";


export type CartItemRowProps = {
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

export function CartItemRow({
  isPending,
  item,
  onRemoveItem,
  onUpdateQuantity,
}: CartItemRowProps) {
  const nextTier = item.nextTier;
  const hasNextTier = Boolean(
    nextTier && nextTier.minimumQuantity > item.quantity,
  );
  const neededForNextTier = nextTier
    ? nextTier.minimumQuantity - item.quantity
    : 0;
  const nextTierDiscount = nextTier
    ? Math.round(nextTier.discountBasisPoints / 100)
    : 0;

  return (
    <Card
      className={cn(
        "p-4 sm:p-5 border border-border/60 transition-opacity bg-surface",
        isPending && "opacity-60 pointer-events-none",
      )}
      variant="secondary"
    >
      <div className="grid grid-cols-[5.5rem_1fr] sm:grid-cols-[6.5rem_1fr_auto] gap-4 sm:gap-5 items-center">
        <Link
          className="relative aspect-square size-22 sm:size-26 overflow-hidden rounded-card bg-overlay/40 border border-border/40 shrink-0 group block"
          href={`/shop/${item.product.slug}`}
        >
          <CdnImage
            alt={item.product.image?.alt ?? item.product.title}
            className="object-contain p-1.5 transition-transform duration-base motion-safe:group-hover:scale-105"
            fallbackType="product"
            fill
            media={item.product.image}
            sizes="(max-width: 640px) 88px, 104px"
            variant="thumbnail"
          />
        </Link>

        {/* Product Info */}
        <div className="min-w-0 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-inline">
            <Link
              className="type-body font-semibold text-foreground hover:text-accent transition-colors line-clamp-1"
              href={`/shop/${item.product.slug}`}
            >
              {item.product.title}
            </Link>

            {/* Mobile-only trash button */}
            <button
              aria-label="حذف از سبد خرید"
              className="text-muted hover:text-danger p-1 sm:hidden transition-colors cursor-pointer"
              disabled={isPending}
              onClick={() => onRemoveItem(item.id, item.variant.id)}
              type="button"
            >
              <TrashIcon className="size-4" />
            </button>
          </div>

          <p className="type-caption text-muted flex items-center gap-1.5">
            <span>{item.variant.title}</span>
            {item.variant.sku ? (
              <>
                <span className="opacity-50">·</span>
                <span className="font-mono type-caption text-muted">
                  {item.variant.sku}
                </span>
              </>
            ) : null}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <div className="flex items-baseline gap-1 type-caption">
              <span className="text-muted">قیمت واحد:</span>
              <span className="font-semibold text-foreground">
                {formatMoney(item.unitPrice)}
              </span>
            </div>

            {item.baseUnitPrice > item.unitPrice ? (
              <del className="type-caption text-muted line-through">
                {formatMoney(item.baseUnitPrice)}
              </del>
            ) : null}

            {item.savingsAmount > 0 ? (
              <Chip
                className="type-label"
                color="success"
                size="sm"
                variant="soft"
              >
                سود: {formatMoney(item.savingsAmount)}
              </Chip>
            ) : null}
          </div>
        </div>

        {/* Actions & Stepper (Full row on mobile, right column on desktop) */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/40 col-span-2 sm:col-span-1">
          {/* Desktop delete button */}
          <div className="hidden sm:flex items-center">
            <button
              aria-label="حذف این کالا"
              className="text-muted hover:text-danger p-1.5 rounded-control hover:bg-danger/10 transition-colors cursor-pointer"
              disabled={isPending}
              onClick={() => onRemoveItem(item.id, item.variant.id)}
              title="حذف کالا"
              type="button"
            >
              <TrashIcon className="size-4.5" />
            </button>
          </div>

          {/* Stepper with morphing 1-quantity minus button */}
          <div className="flex items-center border border-border/80 bg-background-secondary rounded-card p-0.5 shadow-surface">
            <button
              aria-label="افزایش تعداد"
              className="size-control-sm grid place-items-center text-foreground hover:text-accent hover:bg-overlay/60 rounded-control transition-colors disabled:opacity-30 cursor-pointer"
              disabled={isPending}
              onClick={() =>
                onUpdateQuantity(item.variant.id, item.quantity + 1, item.id)
              }
              type="button"
            >
              <PlusIcon className="size-4" />
            </button>

            <span className="min-w-8 text-center type-body font-semibold tabular-nums">
              {formatNumber(item.quantity)}
            </span>

            <button
              aria-label={item.quantity === 1 ? "حذف کالا" : "کاهش تعداد"}
              className={cn(
                "size-control-sm grid place-items-center rounded-control transition-colors disabled:opacity-30 cursor-pointer",
                item.quantity === 1
                  ? "text-danger hover:bg-danger/10"
                  : "text-foreground hover:text-accent hover:bg-overlay/60",
              )}
              disabled={isPending}
              onClick={() => {
                if (item.quantity === 1) {
                  onRemoveItem(item.id, item.variant.id);
                } else {
                  onUpdateQuantity(item.variant.id, item.quantity - 1, item.id);
                }
              }}
              type="button"
            >
              {item.quantity === 1 ? (
                <TrashIcon className="size-4" />
              ) : (
                <MinusIcon className="size-4" />
              )}
            </button>
          </div>

          {/* Total line price */}
          <div className="flex sm:flex-col items-baseline sm:items-end gap-1">
            <span className="type-caption text-muted sm:hidden">مجموع:</span>
            <span className="type-body font-semibold text-foreground tabular-nums">
              {formatMoney(item.lineTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Motivational Next Tier Discount Callout */}
      {hasNextTier && nextTier ? (
        <div className="mt-4 rounded-card bg-accent/5 border border-accent/15 p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="type-label text-foreground">
              با افزودن{" "}
              <span className="text-accent underline font-semibold">
                {formatNumber(neededForNextTier)} عدد دیگر
              </span>
              ، از{" "}
              <span className="text-accent font-semibold">
                {formatNumber(nextTierDiscount)}٪ تخفیف پلکانی
              </span>{" "}
              بهره‌مند شوید!
            </p>
            <button
              className="type-label text-accent hover:underline cursor-pointer inline-flex items-center gap-1"
              disabled={isPending}
              onClick={() =>
                onUpdateQuantity(
                  item.variant.id,
                  nextTier.minimumQuantity,
                  item.id,
                )
              }
              type="button"
            >
              افزودن به حد نصاب ({formatNumber(nextTier.minimumQuantity)} عدد)
              <ArrowLeftIcon aria-hidden="true" className="size-4" />
            </button>
          </div>
          <ProgressBar
            aria-label="پیشرفت تخفیف پلکانی"
            className="w-full"
            color="accent"
            maxValue={nextTier.minimumQuantity}
            size="sm"
            value={item.quantity}
          >
            <ProgressBar.Track className="h-1.5 bg-accent/20 rounded-full overflow-hidden">
              <ProgressBar.Fill className="bg-accent rounded-full h-full transition-[width] duration-base" />
            </ProgressBar.Track>
          </ProgressBar>
        </div>
      ) : null}
    </Card>
  );
}
