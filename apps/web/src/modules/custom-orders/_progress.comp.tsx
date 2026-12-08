import { CheckCircle as CheckCircleIcon } from "@solar-icons/react-perf/category/ui/Linear";
import { match, P } from "ts-pattern";

import { formatNumber } from "@/shared/lib";
import { StatusMessage } from "@/shared/ui";

import {
  customOrderForwardStatuses,
  type CustomOrderStatus,
  customOrderStatusLabels,
} from "./status.util";

export type CustomOrderProgressProps = {
  cancellationReason: string | null;
  status: CustomOrderStatus;
};

/** The 8 forward statuses as a step list; cancelled and expired show a danger status message instead. */
export function CustomOrderProgress({ cancellationReason, status }: CustomOrderProgressProps) {
  return match(status)
    .with("cancelled", () => (
      <StatusMessage tone="danger">
        {cancellationReason ? `سفارش لغو شد: ${cancellationReason}` : "این سفارش لغو شده است."}
      </StatusMessage>
    ))
    .with("expired", () => (
      <StatusMessage tone="danger">
        مهلت پرداخت بیعانهٔ این سفارش به پایان رسیده است.
      </StatusMessage>
    ))
    .with(
      P.union(
        "awaiting-deposit",
        "deposit-paid",
        "design-review",
        "in-production",
        "awaiting-balance",
        "ready-to-ship",
        "shipped",
        "delivered",
      ),
      (forwardStatus) => {
        const currentIndex = customOrderForwardStatuses.indexOf(forwardStatus);

        return (
          <nav aria-label="پیشرفت سفارش">
            <ol className="type-body flex flex-wrap gap-x-5 gap-y-2">
              {customOrderForwardStatuses.map((step, index) => {
                const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "future";

                return (
                  <li key={step} aria-current={state === "current" ? "step" : undefined}>
                    {match(state)
                      .with("done", () => (
                        <span className="min-h-control-sm inline-flex items-center gap-2">
                          <CheckCircleIcon aria-hidden="true" className="text-accent size-5 shrink-0" />
                          {customOrderStatusLabels[step]}
                        </span>
                      ))
                      .with("current", () => (
                        <span className="min-h-control-sm inline-flex items-center gap-2 font-semibold">
                          <span
                            aria-hidden="true"
                            className="bg-accent text-accent-foreground type-label grid size-6 shrink-0 place-items-center rounded-full"
                          >
                            {formatNumber(index + 1)}
                          </span>
                          {customOrderStatusLabels[step]}
                        </span>
                      ))
                      .with("future", () => (
                        <span className="text-muted min-h-control-sm inline-flex items-center gap-2">
                          <span aria-hidden="true" className="type-label grid size-6 shrink-0 place-items-center">
                            {formatNumber(index + 1)}
                          </span>
                          {customOrderStatusLabels[step]}
                        </span>
                      ))
                      .exhaustive()}
                  </li>
                );
              })}
            </ol>
          </nav>
        );
      },
    )
    .exhaustive();
}
