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
export function TierPriceList({ activeTier, isInCart, onTierPress, variant }: TierPriceListProps) {
  const tiers = sortedTiers(variant);

  if (tiers.length === 0) return null;

  return (
    <div className="rounded-card border border-border/80 bg-surface-secondary/40 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="bg-accent/10 text-accent grid size-7 place-items-center rounded-control">
            <TagPriceIcon className="size-4" />
          </div>
          <h3 className="type-body font-semibold text-foreground">
            تخفیف پلکانی خرید عمده (پله‌ای)
          </h3>
        </div>
        <span className="text-muted type-caption">
          با افزایش تعداد، پله تخفیف ارتقا می‌یابد
        </span>
      </div>

      <div aria-label="پله‌های تخفیف خرید عمده" className="flex flex-col gap-2" role="group">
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
                "group relative flex h-auto w-full items-center justify-between gap-3 rounded-card border p-3 text-start whitespace-normal transition cursor-pointer",
                isActive
                  ? "border-accent bg-accent/10 shadow-surface ring-1 ring-accent/30"
                  : "border-border/60 bg-surface hover:border-border hover:bg-surface-secondary/60",
              )}
              isSelected={isActive}
              onChange={() => onTierPress(tier.minimumQuantity)}
              variant="ghost"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-control type-label ${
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
                      پله {formatNumber(rank)}: از {formatNumber(tier.minimumQuantity)} عدد به بالا
                    </span>
                    {discountPercent > 0 ? (
                      <span className="tone-danger rounded-control px-1.5 py-0.5 type-label">
                        {formatNumber(discountPercent)}٪ تخفیف
                      </span>
                    ) : null}
                  </span>
                  <span className="text-muted type-caption block mt-0.5">
                    {isActive
                      ? "تخفیف این پله برای سفارش شما فعال است"
                      : isInCart
                        ? `کلیک کنید تا تعداد به ${formatNumber(tier.minimumQuantity)} عدد افزایش یابد`
                        : "برای فعال‌سازی این پله ضربه بزنید"}
                  </span>
                </span>
              </span>

              <span className="block text-end shrink-0">
                <span className="inline-flex items-center gap-1 type-label text-foreground">
                  <span>{formatNumber(tier.unitPrice)}</span>
                  <TomanIcon className="size-3 text-muted" />
                </span>
                <span className="text-muted type-caption block">قیمت هر عدد</span>
              </span>
            </ToggleButton>
          );
        })}
      </div>
    </div>
  );
}
