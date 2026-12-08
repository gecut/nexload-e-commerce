"use client";

import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";
import { TextButton } from "@/shared/ui";

import { type WizardStage, wizardStages } from "./_wizard-state.util";

/** Each step's name in the list and its heading line inside the card. */
export const customOrderStageCopy: Record<WizardStage, { description: string; title: string }> = {
  base: { description: "مدل کلاه، پارچه و تعداد کل را انتخاب کنید.", title: "مدل و تعداد" },
  matrix: { description: "رنگ‌ها را انتخاب کنید و تعداد را میان سایزها تقسیم کنید.", title: "رنگ و سایز" },
  notes: { description: "هر نکته‌ای که کارگاه باید بداند بنویسید.", title: "توضیحات" },
  placements: { description: "جایگاه‌های چاپ یا گلدوزی و فایل طرح هر کدام را مشخص کنید.", title: "طرح" },
  review: { description: "سفارش را مرور کنید و بیعانه را بپردازید.", title: "بازبینی و پرداخت" },
};

export type CustomOrderStepListProps = {
  current: WizardStage;
  onGoTo: (stage: WizardStage) => void;
};

/**
 * The five steps at the top of the step card. Done steps are pressable to go back; future steps are
 * muted text. No connecting lines. A phone shows one line instead of the list.
 */
export function CustomOrderStepList({ current, onGoTo }: CustomOrderStepListProps) {
  const currentIndex = wizardStages.indexOf(current);

  return (
    <nav aria-label="مراحل سفارش">
      <p className="type-label text-muted sm:hidden">
        مرحلهٔ {formatNumber(currentIndex + 1)} از {formatNumber(wizardStages.length)} — {customOrderStageCopy[current].title}
      </p>
      <ol className="type-body hidden flex-wrap gap-x-6 gap-y-2 sm:flex">
        {wizardStages.map((stage, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "future";

          return (
            <li key={stage} aria-current={state === "current" ? "step" : undefined}>
              {match(state)
                .with("done", () => (
                  <TextButton
                    className="text-foreground min-h-control-sm inline-flex cursor-pointer items-center gap-2"
                    onPress={() => onGoTo(stage)}
                    type="button"
                  >
                    <CheckCircleIcon aria-hidden="true" className="text-accent size-5" />
                    {customOrderStageCopy[stage].title}
                  </TextButton>
                ))
                .with("current", () => (
                  <span className="min-h-control-sm inline-flex items-center gap-2 font-semibold">
                    <span
                      aria-hidden="true"
                      className="bg-accent text-accent-foreground type-label grid size-6 place-items-center rounded-full"
                    >
                      {formatNumber(index + 1)}
                    </span>
                    {customOrderStageCopy[stage].title}
                  </span>
                ))
                .with("future", () => (
                  <span className="text-muted min-h-control-sm inline-flex items-center gap-2">
                    <span aria-hidden="true" className="type-label grid size-6 place-items-center">
                      {formatNumber(index + 1)}
                    </span>
                    {customOrderStageCopy[stage].title}
                  </span>
                ))
                .exhaustive()}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
