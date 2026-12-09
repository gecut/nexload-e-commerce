"use client";

import { cn } from "@heroui/styles";
import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import { formatNumber } from "@/shared/lib";
import { TextButton } from "@/shared/ui";

import { type WizardStage, wizardStages } from "./_wizard-state.util";

/**
 * Each step's short name in the stepper and its heading: a polite request in the plural, so the
 * step reads as one task; the questions inside it are short nouns («مدل»، «رنگ»).
 */
export const customOrderStageCopy: Record<WizardStage, { question: string; title: string }> = {
  base: { question: "کلاه خود را انتخاب کنید", title: "کلاه" },
  matrix: { question: "رنگ و سایزها را مشخص کنید", title: "رنگ و سایز" },
  placements: { question: "طرح کلاه را مشخص کنید", title: "طرح" },
  review: { question: "سفارش را بازبینی و پرداخت کنید", title: "پرداخت" },
};

export type CustomOrderStepListProps = {
  current: WizardStage;
  onGoTo: (stage: WizardStage) => void;
};

type StepState = "current" | "done" | "future";

/** A grey track with an accent fill that grows from the inline start when the step is reached. */
function Bar({ state }: { state: StepState }) {
  return (
    <span aria-hidden="true" className="bg-surface-secondary block h-1 w-full overflow-hidden rounded-full">
      <span className={cn("stepper-fill bg-accent block h-full rounded-full", state === "future" ? "scale-x-0" : "scale-x-100")} />
    </span>
  );
}

/**
 * The four steps above the open step column: a thin bar per step, accent up to the current one,
 * with its name and number (a check once done) from sm up. A phone shows the bars and one line.
 * Done steps are pressable to go back; future steps are not.
 */
export function CustomOrderStepList({ current, onGoTo }: CustomOrderStepListProps) {
  const currentIndex = wizardStages.indexOf(current);

  return (
    <nav aria-label="مراحل سفارش" className="grid gap-3">
      <ol className="grid grid-cols-4 gap-2 sm:gap-3">
        {wizardStages.map((stage, index) => {
          const state: StepState = index < currentIndex ? "done" : index === currentIndex ? "current" : "future";
          const title = customOrderStageCopy[stage].title;
          // A phone keeps the name for screen readers only; the line under the bars names the step.
          const labelClass = "sr-only sm:not-sr-only sm:inline-flex sm:items-center sm:gap-2";

          return (
            <li key={stage} aria-current={state === "current" ? "step" : undefined}>
              {match(state)
                .with("done", () => (
                  // TextButton keeps a 44px touch height and centres its content; with the label
                  // hidden on a phone that pushed the bar below the others. Content starts at the
                  // top, the minimum goes, and `hit-area` keeps the touch target.
                  <TextButton
                    className="text-foreground grid h-auto min-h-0 w-full cursor-pointer grid-cols-1 content-start items-start justify-items-stretch gap-2 text-start"
                    onPress={() => onGoTo(stage)}
                    type="button"
                  >
                    <Bar state={state} />
                    <span className={labelClass}>
                      <CheckCircleIcon aria-hidden="true" className="text-accent size-5 shrink-0" />
                      {title}
                    </span>
                  </TextButton>
                ))
                .with("current", () => (
                  <span className="grid gap-2 font-semibold">
                    <Bar state={state} />
                    <span className={labelClass}>
                      <span
                        aria-hidden="true"
                        className="bg-accent text-accent-foreground type-label grid size-5 shrink-0 place-items-center rounded-full"
                      >
                        {formatNumber(index + 1)}
                      </span>
                      {title}
                    </span>
                  </span>
                ))
                .with("future", () => (
                  <span className="text-muted grid gap-2">
                    <Bar state={state} />
                    <span className={labelClass}>
                      <span aria-hidden="true" className="type-label grid size-5 shrink-0 place-items-center">
                        {formatNumber(index + 1)}
                      </span>
                      {title}
                    </span>
                  </span>
                ))
                .exhaustive()}
            </li>
          );
        })}
      </ol>
      <p aria-hidden="true" className="type-label text-muted sm:hidden">
        مرحلهٔ {formatNumber(currentIndex + 1)} از {formatNumber(wizardStages.length)} · {customOrderStageCopy[current].title}
      </p>
    </nav>
  );
}
