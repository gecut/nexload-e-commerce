"use client";

import { Button } from "@heroui/react";

import { LinkButton } from "@/shared/ui/link-button";

import type { StudioStage } from "./custom-order-data";

const INQUIRY_SUBJECT = "درخواست سفارش اختصاصی";
const INQUIRY_HREF = `/contact?subject=${encodeURIComponent(INQUIRY_SUBJECT)}`;

const actionClass = "min-h-12 flex-1 rounded-control px-4 font-semibold";

/** The back and forward controls of the demo; the last step leaves for the inquiry form. */
export function StageActions({
  canContinue,
  onBack,
  onNext,
  showBack,
  stage,
}: {
  canContinue: boolean;
  onBack: () => void;
  onNext: () => void;
  showBack: boolean;
  stage: StudioStage;
}) {
  return (
    <div className="mt-7 flex gap-3">
      {showBack ? (
        <Button
          className={`border-border border ${actionClass}`}
          onPress={onBack}
          type="button"
        >
          بازگشت
        </Button>
      ) : null}
      {stage === "review" ? (
        <LinkButton className={actionClass} href={INQUIRY_HREF}>
          ارسال درخواست
        </LinkButton>
      ) : (
        <Button
          className={`bg-accent text-accent-foreground ${actionClass}`}
          isDisabled={!canContinue}
          onPress={onNext}
          type="button"
        >
          ادامه
        </Button>
      )}
    </div>
  );
}
