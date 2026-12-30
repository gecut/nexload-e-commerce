"use client";

import { Button } from "@heroui/react";
import { useEffect, useId, useRef, useState } from "react";
import { match } from "ts-pattern";

import { SectionHeader, StatusMessage, StatusRegion } from "@/shared/ui";

import { returnDeadlineText } from "./_return-draft.util";
import { ReturnForm } from "./_return-form.comp.client";
import { ReturnRequest } from "./_return-request.comp";
import { type OrderReturnsOptions, useOrderReturns } from "./returns.feature.client";

/** `sent` is the closed form right after a request, with its confirmation. */
type Stage = "closed" | "form" | "sent";

/** The return requests of an order, and the form for the next one. An order without either renders nothing. */
export function OrderReturnsSection(props: OrderReturnsOptions) {
  const { order } = props;
  const { can, deadline, formContext, isOpening, notice, open, options, photoUrl, refusal } = useOrderReturns(props);
  const [stage, setStage] = useState<Stage>("closed");
  const titleId = useId();
  const section = useRef<HTMLElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const shownStage = useRef(stage);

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

  async function openForm() {
    const opening = await open();

    if (opening === "form") setStage("form");
    // The refreshed order takes the pressed button away.
    if (opening === "refused") section.current?.focus();
  }

  if (!can.request && !refusal && !notice && order.returns.length === 0)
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
        <ReturnForm context={formContext} onClose={setStage} options={options} />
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
          {can.request ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="type-body text-muted min-w-0 flex-1 basis-60">
                {deadline
                  ? returnDeadlineText(deadline)
                  : "برای هر کالا یک درخواست جدا بفرستید."}
              </p>
              <Button
                isDisabled={isOpening}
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
          {refusal && refusal !== notice?.text ? (
            <p className="type-body text-muted">{refusal}</p>
          ) : null}
          <StatusRegion message={notice} />
        </>
      )}
      {order.returns.length > 0 ? (
        <ul aria-label="درخواست‌های شما" className="grid gap-3">
          {order.returns.map((request) => (
            <li key={String(request.id)}>
              <ReturnRequest photoUrl={photoUrl} request={request} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
