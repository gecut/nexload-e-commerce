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

import { cancelConsequence } from "./_cancel-consequence.util";
import { OrderEvents } from "./_events.comp";
import { type OrderMainAction, orderNextStep } from "./_next-step.util";
import { cancelOrder, correctTrackingCode, moveOrder } from "./_operations.adapter";
import { RefundCard, refundPlaces, type RefundRejection } from "./_refund-card.comp";

type StaffOrderView = z.output<typeof staffOrderViewSchema>;
type StaffOrderAction = StaffOrderView["actions"][number];

const mainSteps = {
  delivered: { done: "تحویل ثبت شد.", label: "ثبت تحویل" },
  processing: { done: "آماده‌سازی شروع شد.", label: "شروع آماده‌سازی" },
  shipped: { done: "ارسال ثبت شد.", label: "ثبت ارسال" },
} as const satisfies Record<OrderMainAction, { done: string; label: string }>;

const CANCEL_CONFLICT = "لغو نشد. یا وضعیت سفارش عوض شده، یا پرداخت مشتری در حال بررسی است.";

/** The one place of the card where an action of the server stands; its refusal has the same name. */
function placeOf(action: StaffOrderAction): "cancel" | "main" | "tracking" {
  return match(action)
    .with("processing", "shipped", "delivered", () => "main" as const)
    .with("cancel", () => "cancel" as const)
    .with("set-tracking-code", () => "tracking" as const)
    .exhaustive();
}

/** Whether the parcel is or was on its way, so that the carrier knows it. */
function wasSent(status: StaffOrderView["order"]["status"]): boolean {
  return match(status)
    .with("shipped", "delivered", () => true)
    .with("pending-payment", "paid", "processing", "cancelled", "expired", () => false)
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
  const [askedRefundId, setAskedRefundId] = useState<RefundRejection["refundId"]>(null);
  const rejectionBlock = usePanelBlock(dismiss, openRefunds.some(({ id }) => id === askedRefundId));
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
      () => moveOrder({ orderId, status, ...(checked ? { trackingCode: checked.code } : {}) }),
      { done: mainSteps[status].done, place: "main" },
    );
  };

  const cancel = (reason: string) => {
    void run(
      () => cancelOrder({ orderId, reason }),
      { conflict: CANCEL_CONFLICT, done: "سفارش لغو شد.", place: "cancel" },
    );
  };

  const saveCode = (trackingCode: string) => run(
    () => correctTrackingCode({ orderId, trackingCode }),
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
      consequence={cancelConsequence(order.status)}
      onConfirm={cancel}
      refusal={refusalAt("cancel")}
    />
  );

  const trackingUrl = wasSent(order.status) ? order.trackingUrl : null;
  const trackingPart = (canCorrect || trackingUrl !== null) && (
    <TrackingCorrection
      block={correction}
      busy={isWaiting}
      canCorrect={canCorrect}
      code={order.trackingCode}
      onSave={saveCode}
      refusal={refusalAt("tracking")}
      trackingUrl={trackingUrl}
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
            ...openRefunds.map(({ id }) => refundPlaces(id).settle),
            ...(rejectionBlock.isOpen && askedRefundId !== null ? [refundPlaces(askedRefundId).reject] : [])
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
        <RefundCard
          blocked={blocked}
          busy={busy}
          dismiss={dismiss}
          orderedAt={order.createdAt}
          refunds={refunds}
          refusal={refusal}
          rejection={{
            ask: (refundId) => {
              setAskedRefundId(refundId);
              rejectionBlock.open();
            },
            block: rejectionBlock,
            refundId: askedRefundId,
          }}
          run={run}
        />
      )}
      <OrderEvents events={view.events} />
    </>
  );
}
