"use client";

import { Button } from "@heroui/react";
import { useEffect, useId, useRef, useState } from "react";
import { match } from "ts-pattern";

import { browserApi, clientEnv, readableApiError } from "@/shared/lib/client";
import { SectionHeader, StatusMessage, StatusRegion } from "@/shared/ui";

import type { OrderDetail, ReturnOptions } from "./_api.types";
import type { UnansweredReturn } from "./_return-submit.hook.client";

import { returnDeadlineText, returnRefusalText } from "./_return-draft.util";
import { ReturnForm } from "./_return-form.comp.client";
import { openReturn } from "./_return-opening.service";
import { ReturnRequest } from "./_return-request.comp";

export type OrderReturnsSectionProps = {
  /** What the customer can ask for, read with the page; null when it does not matter yet or could not be read. */
  initialOptions: null | ReturnOptions;
  order: Pick<OrderDetail, "availableActions" | "id" | "returns">;
  /** Reads the order again, with its requests and its actions. */
  refreshOrder: () => Promise<void>;
};

/** `sent` is the closed form right after a request, with its confirmation. */
type Stage = "closed" | "form" | "sent";

/** The return requests of an order, and the form for the next one. An order without either renders nothing. */
export function OrderReturnsSection({
  initialOptions,
  order,
  refreshOrder,
}: OrderReturnsSectionProps) {
  const [options, setOptions] = useState(initialOptions);
  const [stage, setStage] = useState<Stage>("closed");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<null | string>(null);
  const [unanswered, setUnanswered] = useState<null | UnansweredReturn>(null);
  const titleId = useId();
  const section = useRef<HTMLElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const shownStage = useRef(stage);
  const canRequest = order.availableActions.includes("request-return");
  const refusal = !canRequest && options ? returnRefusalText(options) : null;

  useEffect(() => {
    if (shownStage.current === stage) return;
    shownStage.current = stage;
    // The form takes the focus itself; when it closes, the focus must not fall back to the top of the page.
    match(stage)
      .with("sent", () => confirmation.current?.focus())
      .with("closed", () => (opener.current ?? section.current)?.focus())
      .with("form", () => undefined)
      .exhaustive();
  }, [stage]);

  async function readOptions() {
    try {
      const next = await browserApi.returns.options({ orderId: order.id });

      setOptions(next);

      return next;
    } catch (cause) {
      setOptions(null);
      setError(readableApiError(cause));

      return null;
    }
  }

  async function openForm() {
    setError(null);
    setIsLoading(true);
    const opening = await openReturn(options, readOptions);

    if (opening.kind === "form") setStage("form");
    if (opening.kind === "refused") {
      setError(opening.message);
      await refreshOrder();
      // The refreshed order takes the pressed button away.
      section.current?.focus();
    }
    setIsLoading(false);
  }

  async function refresh() {
    const [next] = await Promise.all([readOptions(), refreshOrder()]);

    return next;
  }

  if (!canRequest && !refusal && !error && order.returns.length === 0)
    return null;

  return (
    <section
      aria-labelledby={titleId}
      className="scroll-mt-header grid gap-4"
      id="returns"
      ref={section}
      tabIndex={-1}
    >
      <SectionHeader id={titleId} title="بازگرداندن کالا" />
      {stage === "form" && options ? (
        <ReturnForm
          knownReturnIds={order.returns.map(({ id }) => id)}
          onCancel={() => setStage("closed")}
          onOutdated={async (reason) => {
            const next = await refresh();

            // Nothing is left to ask for: the form closes, and its message stays where the button was.
            if (next?.refusal === null) return;
            setError(reason);
            setStage("closed");
          }}
          onSent={async () => {
            await refresh();
            setError(null);
            setStage("sent");
          }}
          onUnanswered={setUnanswered}
          options={options}
          orderId={order.id}
          unanswered={unanswered}
        />
      ) : (
        <>
          {stage === "sent" ? (
            <div
              aria-label="درخواست شما ثبت شد"
              // The focus indicator follows the corners of the message inside.
              className="rounded-soft-lg"
              ref={confirmation}
              role="group"
              tabIndex={-1}
            >
              <StatusMessage
                isLiveRegion={false}
                title="درخواست شما ثبت شد"
                tone="success"
              >
                پاسخ فروشگاه را همین‌جا و در اعلان‌ها می‌بینید.
              </StatusMessage>
            </div>
          ) : null}
          {canRequest ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body text-muted min-w-0 flex-1 basis-60">
                {options?.refusal === null && options.deadline
                  ? returnDeadlineText(options.deadline)
                  : "برای هر کالا یک درخواست جدا بفرستید."}
              </p>
              <Button
                isDisabled={isLoading}
                onPress={() => void openForm()}
                ref={opener}
                variant="secondary"
              >
                {stage === "sent"
                  ? "درخواست برای کالای بعدی"
                  : "درخواست بازگرداندن کالا"}
              </Button>
            </div>
          ) : null}
          {refusal && refusal !== error ? (
            <p className="type-body text-muted">{refusal}</p>
          ) : null}
          <StatusRegion
            message={error ? { text: error, tone: "danger" } : null}
          />
        </>
      )}
      {order.returns.length > 0 ? (
        <ul aria-label="درخواست‌های شما" className="grid gap-3">
          {order.returns.map((request) => (
            <li key={String(request.id)}>
              <ReturnRequest apiUrl={clientEnv.apiUrl} request={request} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
