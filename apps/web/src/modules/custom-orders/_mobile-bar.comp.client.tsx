"use client";

import type { ReactNode } from "react";

import { AltArrowUp as AltArrowUpIcon } from "@solar-icons/react-perf/category/arrows/Linear";
import { useState } from "react";

import { formatNumber } from "@/shared/lib";
import { DrawerSheet, TextButton, TomanIcon } from "@/shared/ui";

import type { Estimate } from "./_estimate.util";
import type { WizardStage } from "./_wizard-state.util";

import { CustomOrderEstimator } from "./_estimator.comp.client";

export type CustomOrderMobileBarProps = {
  /** The step's primary button. */
  action: ReactNode;
  depositRateBasisPoints: number;
  estimate: Estimate;
  onReachTier: (quantity: number) => void;
  stage: WizardStage;
};

type AmountProps = { className: string; label: string; value: number | null };

/** A label and an amount that move to two lines when the bar is too narrow for one. */
function Amount({ className, label, value }: AmountProps) {
  return (
    <span className={`flex flex-wrap items-center gap-x-1 ${className}`}>
      <span>{label}</span>
      <span className="inline-flex items-center gap-0.5 font-semibold whitespace-nowrap tabular-nums">
        {value === null ? "—" : formatNumber(value)}
        {value === null ? null : <TomanIcon className="size-3" />}
      </span>
    </span>
  );
}

/**
 * Below lg the estimator lives here: the order total and the deposit, pressable to open the full
 * estimate in a sheet, beside the step's primary button.
 */
export function CustomOrderMobileBar({ action, depositRateBasisPoints, estimate, onReachTier, stage }: CustomOrderMobileBarProps) {
  const [open, setOpen] = useState(false);
  const quote = estimate.kind === "quote" ? estimate.quote : null;

  return (
    <>
      {/* purchase-bar-safe-padding clears the device safe area; the data attribute lets globals.css */}
      {/* reserve the bar's height after the footer. */}
      {/* flat-exception: floating layer. The bar floats over the page, so it takes shadow-overlay and no edge line. */}
      <div
        className="z-sticky-bar bg-surface shadow-overlay purchase-bar-safe-padding fixed inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:hidden"
        data-mobile-purchase-bar=""
      >
        {/* The amounts wrap instead of clipping: at 320 px the deposit takes its own line under its label. */}
        <TextButton
          aria-label={quote
            ? `برآورد قیمت: جمع ${formatNumber(quote.orderTotal)} تومان، بیعانه ${formatNumber(quote.depositAmount)} تومان`
            : "نمایش برآورد قیمت"}
          className="min-h-control flex h-auto min-w-0 flex-1 cursor-pointer items-center justify-start gap-2 text-start whitespace-normal"
          onPress={() => setOpen(true)}
          type="button"
        >
          <span aria-hidden="true" className="grid min-w-0 gap-0.5">
            <Amount className="type-caption text-muted" label="جمع" value={quote?.orderTotal ?? null} />
            <Amount className="type-label text-accent" label="بیعانه" value={quote?.depositAmount ?? null} />
          </span>
          <AltArrowUpIcon aria-hidden="true" className="text-muted hidden size-4 shrink-0 sm:block" />
        </TextButton>
        <div className="shrink-0">{action}</div>
      </div>
      <DrawerSheet onOpenChange={(next) => setOpen(next)} open={open} title="برآورد قیمت">
        <div className="px-6 pb-6">
          <CustomOrderEstimator
            depositRateBasisPoints={depositRateBasisPoints}
            estimate={estimate}
            onReachTier={onReachTier}
            stage={stage}
            titleAs={null}
          />
        </div>
      </DrawerSheet>
    </>
  );
}
