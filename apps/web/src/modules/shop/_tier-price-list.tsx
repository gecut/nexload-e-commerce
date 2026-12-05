"use client";

import { cn, ToggleButton } from "@heroui/react";
import { TagPrice as TagPriceIcon } from "@solar-icons/react-perf/category/money/Linear";

import { formatNumber } from "@/shared/lib/format";
import { TomanIcon } from "@/shared/ui/toman-icon";

import type { PurchaseTier, PurchaseVariant } from "./_purchase-state";

import { sortedTiers } from "./_purchase-state";

export type TierPriceListProps = {
  activeTier: PurchaseTier | undefined;
  isInCart: boolean;
  onTierPress: (minimumQuantity: number) => void;
  variant: PurchaseVariant;
};

/** The variant's quantity tiers; pressing one sets the quantity to its minimum. */
export function TierPriceList({
  activeTier,
  isInCart,
  onTierPress,
  variant,
}: TierPriceListProps) {
  const tiers = sortedTiers(variant);

  if (tiers.length === 0) return null;

  return (
    <div className="rounded-card border-border/80 bg-surface-secondary/40 border p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="bg-accent/10 text-accent rounded-control grid size-7 place-items-center">
            <TagPriceIcon className="size-4" />
          </div>
          <h3 className="type-body text-foreground font-semibold">
            تخفیف پلکانی خرید عمده (پله‌ای)
          </h3>
        </div>
        <span className="text-muted type-caption">
          با افزایش تعداد، پله تخفیف ارتقا می‌یابد
        </span>
      </div>

      <div
        aria-label="پله‌های تخفیف خرید عمده"
        className="flex flex-col gap-2"
        role="group"
      >
        {tiers.map((tier, index) => {
          const rank = index + 1;
          const isActive = activeTier?.minimumQuantity === tier.minimumQuantity;
          const discountPercent = Math.round(
            ((variant.price - tier.unitPrice) / variant.price) * 100,
          );

          return (
            <ToggleButton
              key={tier.minimumQuantity}
              className={cn(
                "group rounded-card relative flex h-auto w-full cursor-pointer items-center justify-between gap-3 border p-3 text-start whitespace-normal transition",
                isActive
                  ? "border-accent bg-accent/10 shadow-surface ring-accent/30 ring-1"
                  : "border-border/60 bg-surface hover:border-border hover:bg-surface-secondary/60",
              )}
              isSelected={isActive}
              onChange={() => onTierPress(tier.minimumQuantity)}
              variant="ghost"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={`rounded-control type-label flex size-7 shrink-0 items-center justify-center ${
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-secondary text-muted group-hover:text-foreground"
                  }`}
                >
                  {formatNumber(rank)}
                </span>
                <span className="block min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="type-label text-foreground">
                      پله {formatNumber(rank)}: از{" "}
                      {formatNumber(tier.minimumQuantity)} عدد به بالا
                    </span>
                    {discountPercent > 0 ? (
                      <span className="tone-danger rounded-control type-label px-1.5 py-0.5">
                        {formatNumber(discountPercent)}٪ تخفیف
                      </span>
                    ) : null}
                  </span>
                  <span className="text-muted type-caption mt-0.5 block">
                    {isActive
                      ? "تخفیف این پله برای سفارش شما فعال است"
                      : isInCart
                        ? `کلیک کنید تا تعداد به ${formatNumber(tier.minimumQuantity)} عدد افزایش یابد`
                        : "برای فعال‌سازی این پله ضربه بزنید"}
                  </span>
                </span>
              </span>

              <span className="block shrink-0 text-end">
                <span className="type-label text-foreground inline-flex items-center gap-1">
                  <span>{formatNumber(tier.unitPrice)}</span>
                  <TomanIcon className="text-muted size-3" />
                </span>
                <span className="text-muted type-caption block">
                  قیمت هر عدد
                </span>
              </span>
            </ToggleButton>
          );
        })}
      </div>
    </div>
  );
}
