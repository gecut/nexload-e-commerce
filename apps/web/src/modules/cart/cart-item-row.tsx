"use client";

import { Card, Chip, ProgressBar } from "@heroui/react";
import { cn } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { TrashBinTrash as TrashIcon } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { CodeText } from "@/shared/ui/code-text";
import { Money } from "@/shared/ui/money";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { StatusRegion } from "@/shared/ui/status-region";
import { TextButton } from "@/shared/ui/text-button";

import type { CartItemData } from "./cart-provider";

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

export function CartItemRow({
  error = null,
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
        "border-border/60 bg-surface border p-4 transition-opacity sm:p-5",
        isPending && "pointer-events-none opacity-60",
      )}
      variant="secondary"
    >
      <div className="grid grid-cols-[5.5rem_1fr] items-center gap-4 sm:grid-cols-[6.5rem_1fr_auto] sm:gap-5">
        <Link
          className="rounded-card bg-overlay/40 border-border/40 group relative block aspect-square size-22 shrink-0 overflow-hidden border sm:size-26"
          href={`/shop/${item.product.slug}`}
        >
          <CdnImage
            alt={item.product.image?.alt ?? item.product.title}
            className="duration-base object-contain p-1.5 transition-transform motion-safe:group-hover:scale-105"
            fallbackType="product"
            fill
            media={item.product.image}
            sizes="(max-width: 640px) 88px, 104px"
            variant="thumbnail"
          />
        </Link>

        {/* Product Info */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="gap-inline flex items-center justify-between">
            <Link
              className="type-body text-foreground hover:text-accent min-h-control-sm flex min-w-0 items-center font-semibold transition-colors"
              href={`/shop/${item.product.slug}`}
            >
              <span className="line-clamp-1">{item.product.title}</span>
            </Link>

            {/* Mobile-only trash button */}
            <TextButton
              aria-label="حذف از سبد خرید"
              className="text-muted hover:text-danger cursor-pointer p-1 transition-colors sm:hidden"
              isDisabled={isPending}
              onPress={() => onRemoveItem(item.id, item.variant.id)}
              type="button"
            >
              <TrashIcon className="size-4" />
            </TextButton>
          </div>

          <p className="type-caption text-muted flex items-center gap-1.5">
            <span>{item.variant.title}</span>
            {item.variant.sku ? (
              <>
                <span className="opacity-50">·</span>
                <span className="type-caption text-muted">
                  <CodeText>{item.variant.sku}</CodeText>
                </span>
              </>
            ) : null}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <div className="type-caption flex items-baseline gap-1">
              <span className="text-muted">قیمت واحد:</span>
              <span className="text-foreground font-semibold">
                <Money amount={item.unitPrice} />
              </span>
            </div>

            {item.baseUnitPrice > item.unitPrice ? (
              <del className="type-caption text-muted line-through">
                <Money amount={item.baseUnitPrice} />
              </del>
            ) : null}

            {item.savingsAmount > 0 ? (
              <Chip
                className="type-label"
                color="success"
                size="sm"
                variant="soft"
              >
                سود: <Money amount={item.savingsAmount} />
              </Chip>
            ) : null}
          </div>
        </div>

        {/* Actions & Stepper (Full row on mobile, right column on desktop) */}
        <div className="border-border/40 col-span-2 flex items-center justify-between gap-3 border-t pt-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0">
          {/* Desktop delete button */}
          <div className="hidden items-center sm:flex">
            <TextButton
              aria-label="حذف این کالا"
              className="text-muted hover:text-danger rounded-control hover:bg-danger/10 cursor-pointer p-1.5 transition-colors"
              isDisabled={isPending}
              onPress={() => onRemoveItem(item.id, item.variant.id)}
              type="button"
            >
              <TrashIcon className="size-4.5" />
            </TextButton>
          </div>

          <QuantityStepper
            isDisabled={isPending}
            label={`تعداد ${item.product.title}`}
            onChange={(next) =>
              onUpdateQuantity(item.variant.id, next, item.id)
            }
            onRemove={() => onRemoveItem(item.id, item.variant.id)}
            value={item.quantity}
          />

          {/* Total line price */}
          <div className="flex items-baseline gap-1 sm:flex-col sm:items-end">
            <span className="type-caption text-muted sm:hidden">مجموع:</span>
            <span className="type-body text-foreground font-semibold tabular-nums">
              <Money amount={item.lineTotal} />
            </span>
          </div>
        </div>
      </div>

      {/* Motivational Next Tier Discount Callout */}
      {hasNextTier && nextTier ? (
        <div className="rounded-card bg-accent/5 border-accent/15 mt-4 border p-3 sm:p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="type-label text-foreground">
              با افزودن{" "}
              <span className="text-accent font-semibold underline">
                {formatNumber(neededForNextTier)} عدد دیگر
              </span>
              ، از{" "}
              <span className="text-accent font-semibold">
                {formatNumber(nextTierDiscount)}٪ تخفیف پلکانی
              </span>{" "}
              بهره‌مند شوید!
            </p>
            <TextButton
              className="type-label text-accent inline-flex cursor-pointer items-center gap-1 whitespace-normal hover:underline"
              isDisabled={isPending}
              onPress={() =>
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
            </TextButton>
          </div>
          <ProgressBar
            aria-label="پیشرفت تخفیف پلکانی"
            className="w-full"
            color="accent"
            maxValue={nextTier.minimumQuantity}
            size="sm"
            value={item.quantity}
          >
            <ProgressBar.Track className="bg-accent/20 h-1.5 overflow-hidden rounded-full">
              <ProgressBar.Fill className="bg-accent duration-base h-full rounded-full transition-[width]" />
            </ProgressBar.Track>
          </ProgressBar>
        </div>
      ) : null}

      <StatusRegion
        className={error ? "mt-3" : undefined}
        message={error ? { text: error, tone: "danger" } : null}
      />
    </Card>
  );
}
