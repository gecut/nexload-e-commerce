"use client";

import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { orderStatusLabels } from "@repo/schema/orders/labels";
import { useId, useState } from "react";
import { match } from "ts-pattern";

import type { PanelRefusal, RunPanelCall } from "@/shared/ui/staff-panel.hook";

import { statusTone } from "@/shared/lib/status-tones.constants";
import { checkTrackingCode } from "@/shared/lib/tracking-code.util";
import { ConfirmBlock } from "@/shared/ui/confirm-block.comp.client";
import { NextStepCard } from "@/shared/ui/next-step-card.comp.client";
import { type PanelBlock, usePanelBlock } from "@/shared/ui/panel-block.hook";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { panelNotice } from "@/shared/ui/panel-notice.util";
import { TrackingCodeField, TrackingCorrection } from "@/shared/ui/tracking-code-field.comp.client";

import { OrderEvents } from "./_events.comp";
import { type OrderMainAction, orderNextStep } from "./_next-step.util";
import { orderOperationsClient } from "./_operations.adapter";
import { RefundCard, refundPlaces } from "./_refund-card.comp";

type StaffOrderView = z.output<typeof staffOrderViewSchema>;
type StaffOrderAction = StaffOrderView["actions"][number];

const mainSteps = {
  delivered: { done: "تحویل ثبت شد.", label: "ثبت تحویل" },
  processing: { done: "آماده‌سازی شروع شد.", label: "شروع آماده‌سازی" },
  shipped: { done: "ارسال ثبت شد.", label: "ثبت ارسال" },
} as const satisfies Record<OrderMainAction, { done: string; label: string }>;

const CANCEL_CONFLICT = "لغو نشد. یا وضعیت سفارش عوض شده، یا پرداخت مشتری در حال بررسی است.";
const CLOSES_ORDER = "سفارش بسته می‌شود و کالاها دوباره قابل فروش می‌شوند.";
const CLOSES_PAID_ORDER = `${CLOSES_ORDER} یک «بازگشت وجه» هم باز می‌شود تا پول مشتری را برگردانید.`;

/** The one place of the card where an action of the server stands; its refusal has the same name. */
function placeOf(action: StaffOrderAction): "cancel" | "main" | "tracking" {
  return match(action)
    .with("processing", "shipped", "delivered", () => "main" as const)
    .with("cancel", () => "cancel" as const)
    .with("set-tracking-code", () => "tracking" as const)
    .exhaustive();
}

type CancelPartProps = {
  block: PanelBlock;
  busy: boolean;
  consequence: string;
  onConfirm: (reason: string) => void;
  refusal: string | null;
};

/** The quiet button, and in its place the question before the cancel. */
const CancelPart = ({ block, busy, consequence, onConfirm, refusal }: CancelPartProps) => {
  const { close, isOpen, open, opener } = block;

  if (!isOpen) return <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>لغو سفارش</PanelButton>;

  return (
    <ConfirmBlock
      busy={busy}
      confirmLabel="بله، سفارش لغو شود"
      consequence={consequence}
      onCancel={close}
      onConfirm={onConfirm}
      reasonLabel="دلیل لغو (فقط همکاران می‌بینند)"
      refusal={refusal}
    />
  );
};

export type OrderPanelViewProps = {
  /** Why no button may work now. */
  blocked: string | null;
  busy: boolean;
  /** Clears the refusal. */
  dismiss: () => void;
  isAdmin: boolean;
  refusal: PanelRefusal | null;
  run: RunPanelCall;
  view: StaffOrderView;
};

/** What stands above the form of an order: the next step with its button, the refunds of an admin, and the history. */
export function OrderPanelView({ blocked, busy, dismiss, isAdmin, refusal, run, view }: OrderPanelViewProps) {
  const { actions, order, receiver, trackingRequired } = view;
  const orderId = order.id;
  const codeId = useId();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  const places = actions.map(placeOf);
  // A parcel whose shipping method needs a code never leaves without one, so without a code there is nothing to correct.
  const canCorrect = places.includes("tracking") && order.trackingCode !== null;
  const canCancel = places.includes("cancel");
  const cancellation = usePanelBlock(dismiss, canCancel);
  const correction = usePanelBlock(dismiss, canCorrect);

  const refunds = isAdmin ? view.refunds : [];
  const openRefunds = refunds.filter(({ status }) => status === "pending");
  const step = orderNextStep({
    hasOpenRefund: openRefunds.length > 0,
    isAdmin,
    status: order.status,
    trackingRequired,
  });
  const mainAction = step.mainAction !== null && actions.includes(step.mainAction) ? step.mainAction : null;
  const asksCode = mainAction === "shipped" && trackingRequired;

  const isWaiting = busy || blocked !== null;
  const refusalAt = (place: string) => (refusal?.place === place ? refusal.text : null);

  const goOn = (status: OrderMainAction) => {
    const checked = asksCode ? checkTrackingCode(code, true) : null;

    if (checked && !checked.ok) {
      dismiss();
      setCodeError(checked.message);

      return;
    }
    void run(
      () => orderOperationsClient().orders.transition({
        orderId,
        status,
        ...(checked ? { trackingCode: checked.code } : {}),
      }),
      { done: mainSteps[status].done, place: "main" },
    );
  };

  const cancelOrder = (reason: string) => {
    void run(
      () => orderOperationsClient().orders.cancelByStaff({ orderId, reason }),
      { conflict: CANCEL_CONFLICT, done: "سفارش لغو شد.", place: "cancel" },
    );
  };

  const saveCode = (trackingCode: string) => run(
    () => orderOperationsClient().orders.setTrackingCode({ orderId, trackingCode }),
    { done: "کد رهگیری ذخیره شد.", place: "tracking" },
  );

  const mainButton = mainAction && (
    <PanelButton
      disabled={isWaiting}
      kind="main"
      onClick={() => {
        goOn(mainAction);
      }}
    >
      {mainSteps[mainAction].label}
    </PanelButton>
  );

  const cancelPart = canCancel && (
    <CancelPart
      block={cancellation}
      busy={isWaiting}
      consequence={order.status === "pending-payment" ? CLOSES_ORDER : CLOSES_PAID_ORDER}
      onConfirm={cancelOrder}
      refusal={refusalAt("cancel")}
    />
  );

  const trackingPart = (canCorrect || order.trackingUrl !== null) && (
    <TrackingCorrection
      block={correction}
      busy={isWaiting}
      canCorrect={canCorrect}
      code={order.trackingCode}
      onSave={saveCode}
      refusal={refusalAt("tracking")}
      trackingUrl={order.trackingUrl}
    />
  );

  return (
    <>
      <NextStepCard
        createdAt={order.createdAt}
        followUp={step.followUp}
        mainButton={mainButton}
        notice={panelNotice({
          blocked,
          drawnPlaces: [
            ...(cancellation.isOpen ? ["cancel"] : []),
            ...(correction.isOpen ? ["tracking"] : []),
            ...openRefunds.flatMap(({ id }) => Object.values(refundPlaces(id)))
          ],
          refusal,
        })}
        quietButtons={(cancelPart || trackingPart) && (
          <>
            {cancelPart}
            {trackingPart}
          </>
        )}
        receiver={order.status === "processing" ? receiver : undefined}
        sentence={step.sentence}
        status={{ label: orderStatusLabels[order.status], tone: statusTone("orders", order.status) }}
      >
        {asksCode && (
          <TrackingCodeField
            busy={isWaiting}
            error={codeError}
            id={codeId}
            onChange={(text) => {
              setCode(text);
              setCodeError(null);
            }}
            required
            value={code}
          />
        )}
      </NextStepCard>
      {refunds.length > 0 && (
        <RefundCard blocked={blocked} busy={busy} dismiss={dismiss} refunds={refunds} refusal={refusal} run={run} />
      )}
      <OrderEvents events={view.events} />
    </>
  );
}
