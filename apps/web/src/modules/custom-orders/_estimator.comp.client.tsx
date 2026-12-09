"use client";

import type { ReactNode } from "react";

import { cn } from "@heroui/styles";

import { formatNumber } from "@/shared/lib";
import { Money, TaxLine } from "@/shared/ui";

import type { Estimate } from "./_estimate.util";
import type { WizardStage } from "./_wizard-state.util";

import { CustomOrderTierHint } from "./_tier-hint.comp.client";
import { formatPercent } from "./_wizard-flow.util";

export type CustomOrderEstimatorProps = {
  className?: string;
  depositRateBasisPoints: number;
  estimate: Estimate;
  /** Sets the total to the next tier's minimum; without it the hint has no button. */
  onReachTier?: (quantity: number) => void;
  stage: WizardStage;
  /** The heading level: `h2` in the aside, none in the drawer that titles itself. */
  titleAs?: "h2" | null;
};

type RowProps = { children: ReactNode; className?: string; label: ReactNode };

function Row({ children, className, label }: RowProps) {
  return (
    <div className={cn("flex justify-between gap-3", className)}>
      <dt>{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/** A value, or a dash that keeps the row's height until a price exists. */
function Amount({ value }: { value: number | null }) {
  return value === null ? <span className="text-muted">—</span> : <Money amount={value} />;
}

/**
 * The live price of the order being built (the order-summary pattern of DESIGN-SKILLS §5). The core
 * rows are always drawn, so a price arriving fills them in place instead of pushing the page.
 * The numbers never animate.
 */
export function CustomOrderEstimator({
  className,
  depositRateBasisPoints,
  estimate,
  onReachTier,
  stage,
  titleAs = "h2",
}: CustomOrderEstimatorProps) {
  const quote = estimate.kind === "quote" ? estimate.quote : null;
  const Title = titleAs;

  return (
    <section className={cn("bg-surface-secondary/60 rounded-surface p-6", className)}>
      {Title ? <Title className="type-section-title">برآورد قیمت</Title> : null}
      {stage === "base" ? (
        <p className="type-caption text-muted mt-1">
          برآورد برای یک رنگ؛ تقسیم رنگ‌ها ممکن است قیمت را تغییر دهد
        </p>
      ) : null}
      {estimate.kind === "unpriced" ? (
        <p className="type-body text-muted mt-4">
          {estimate.minimumOrderQuantity === null
            ? "برای دیدن قیمت، مدل و پارچه را انتخاب کنید"
            : `برای دیدن قیمت، حداقل ${formatNumber(estimate.minimumOrderQuantity)} عدد انتخاب کنید`}
        </p>
      ) : null}
      <dl className="type-body mt-5 grid gap-3">
        <Row label={<span className="text-muted">قیمت هر عدد</span>}>
          <Amount value={estimate.kind === "quote" ? estimate.unitPrice : null} />
        </Row>
        {estimate.kind === "quote" && estimate.quote.appliedTier && estimate.tierSaving !== null ? (
          <Row
            className="text-accent"
            label={`تخفیف تعداد (${formatPercent(estimate.quote.appliedTier.discountBasisPoints)}٪)`}
          >
            − <Money amount={estimate.tierSaving} />
          </Row>
        ) : null}
        {estimate.kind === "quote"
          ? estimate.boltSavings.map((saving) => (
            <Row
              key={saving.colorCode}
              className="text-event-soft-foreground"
              label={saving.title ? `تخفیف پارچهٔ کامل — ${saving.title}` : "تخفیف پارچهٔ کامل"}
            >
              − <Money amount={saving.amount} />
            </Row>
          ))
          : null}
        <Row label={<span className="text-muted">جمع کالا</span>}>
          <Amount value={quote?.goodsTotal ?? null} />
        </Row>
        {quote ? (
          <TaxLine
            taxAmount={quote.taxAmount}
            taxIncludedInPrices={quote.taxSnapshot?.pricesIncludeTax ?? false}
          />
        ) : null}
        <Row className="type-section-title mt-2 pt-2" label="جمع سفارش">
          <Amount value={quote?.orderTotal ?? null} />
        </Row>
        <Row className="text-accent" label={`بیعانه (${formatPercent(depositRateBasisPoints)}٪)`}>
          <span className="font-extrabold">
            <Amount value={quote?.depositAmount ?? null} />
          </span>
        </Row>
      </dl>
      <p className="type-caption text-muted mt-4">
        هزینهٔ ارسال و باقی‌مانده هنگام آماده شدن سفارش
      </p>
      {quote?.nextTier && onReachTier ? (
        <CustomOrderTierHint className="mt-5" onReach={onReachTier} tier={quote.nextTier} />
      ) : null}
    </section>
  );
}
