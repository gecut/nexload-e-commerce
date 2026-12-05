"use client";

import { Button, Card, Chip, ProgressBar } from "@heroui/react";
import { cn } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import {
  TrashBinTrash as TrashIcon,
} from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib/format";
import { CdnImage } from "@/shared/ui/cdn-image";
import { CodeText } from "@/shared/ui/code-text";
import { Money } from "@/shared/ui/money";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";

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
            <Button
              aria-label="حذف از سبد خرید"
              className="text-muted hover:text-danger h-auto w-auto min-w-0 p-1 sm:hidden transition-colors hover:bg-transparent cursor-pointer"
              isDisabled={isPending}
              onPress={() => onRemoveItem(item.id, item.variant.id)}
              type="button"
              isIconOnly
              variant="ghost"
            >
              <TrashIcon className="size-4" />
            </Button>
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
            <div className="flex items-baseline gap-1 type-caption">
              <span className="text-muted">قیمت واحد:</span>
              <span className="font-semibold text-foreground">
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
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/40 col-span-2 sm:col-span-1">
          {/* Desktop delete button */}
          <div className="hidden sm:flex items-center">
            <Button
              aria-label="حذف این کالا"
              className="text-muted hover:text-danger h-auto w-auto min-w-0 p-1.5 rounded-control hover:bg-danger/10 transition-colors cursor-pointer"
              isDisabled={isPending}
              onPress={() => onRemoveItem(item.id, item.variant.id)}
              type="button"
              isIconOnly
              variant="ghost"
            >
              <TrashIcon className="size-4.5" />
            </Button>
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
          <div className="flex sm:flex-col items-baseline sm:items-end gap-1">
            <span className="type-caption text-muted sm:hidden">مجموع:</span>
            <span className="type-body font-semibold text-foreground tabular-nums">
              <Money amount={item.lineTotal} />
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
            <Button
              className="type-label text-accent hover:underline cursor-pointer inline-flex h-auto items-center gap-1 px-0 whitespace-normal hover:bg-transparent"
              isDisabled={isPending}
              onPress={() =>
                onUpdateQuantity(
                  item.variant.id,
                  nextTier.minimumQuantity,
                  item.id,
                )
              }
              type="button"
              variant="ghost"
            >
              افزودن به حد نصاب ({formatNumber(nextTier.minimumQuantity)} عدد)
              <ArrowLeftIcon aria-hidden="true" className="size-4" />
            </Button>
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
