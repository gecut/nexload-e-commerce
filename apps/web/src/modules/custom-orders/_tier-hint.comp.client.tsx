"use client";

import { cn } from "@heroui/styles";
import { ArrowLeft as ArrowLeftIcon } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";
import { TextButton } from "@/shared/ui";

import { formatPercent } from "./_wizard-flow.util";

export type CustomOrderTierHintProps = {
  className?: string;
  /** Sets the order's total to the tier's minimum. */
  onReach: (quantity: number) => void;
  tier: { discountBasisPoints: number; minimumQuantity: number };
};

/** The next quantity break and a one-press way to reach it (DESIGN-SKILLS §5, tier hint). */
export function CustomOrderTierHint({ className, onReach, tier }: CustomOrderTierHintProps) {
  return (
    <div
      className={cn(
        "bg-accent/10 rounded-card type-body flex flex-wrap items-center justify-between gap-x-3 gap-y-1 p-4",
        className,
      )}
    >
      <p className="text-foreground">
        با {formatNumber(tier.minimumQuantity)} عدد،{" "}
        <span className="text-accent font-semibold">
          {formatPercent(tier.discountBasisPoints)}٪ تخفیف تعداد
        </span>
      </p>
      <TextButton
        className="text-accent min-h-control-sm inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold"
        onPress={() => onReach(tier.minimumQuantity)}
        type="button"
      >
        رساندن به {formatNumber(tier.minimumQuantity)} عدد
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
      </TextButton>
    </div>
  );
}
