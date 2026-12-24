"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { customOrderStatusLabels } from "@repo/schema/custom-orders/labels";
import { useId, useState } from "react";
import { match } from "ts-pattern";

import type { PanelRefusal, RunPanelCall } from "@/shared/ui/staff-panel.hook";

import { statusTone } from "@/shared/lib/status-tones.constants";
import { checkTrackingCode } from "@/shared/lib/tracking-code.util";
import { CancelOrder } from "@/shared/ui/cancel-order.comp.client";
import { NextStepCard } from "@/shared/ui/next-step-card.comp.client";
import { sharedDeedTexts, sharedSteps } from "@/shared/ui/order-deeds.constants";
import { usePanelBlock } from "@/shared/ui/panel-block.hook";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { panelNotice } from "@/shared/ui/panel-notice.util";
import { TrackingCodeField, TrackingCorrection } from "@/shared/ui/tracking-code-field.comp.client";

import type { DownloadedFilePreview } from "./_file-preview.util";

import { AccountCard } from "./_account-card.comp";
import { DesignCard } from "./_design-card.comp";
import { CustomOrderEvents } from "./_events.comp";
import { type CustomOrderMainAction, customOrderNextStep } from "./_next-step.util";
import {
  addAdjustment,
  cancelCustomOrder,
  moveCustomOrder,
  replaceArtwork,
  saveTrackingCode,
} from "./_operations.adapter";
import { drawnFilePlaces, filePlaces, type FileReplacement } from "./_placements.comp";
import { WorkshopPrintCard } from "./print-card.comp";

type StaffAction = CustomOrderStaffView["actions"][number];

const mainSteps = {
  ...sharedSteps,
  "awaiting-balance": { done: "پایان تولید ثبت شد.", label: "ثبت پایان تولید" },
  "design-review": { done: "بررسی طرح شروع شد.", label: "شروع بررسی طرح" },
  "in-production": { done: "تولید شروع شد.", label: "شروع تولید" },
} as const satisfies Record<CustomOrderMainAction, { done: string; label: string }>;

const CANCEL_CONSEQUENCE = "سفارش بسته می‌شود. پول خودکار برنمی‌گردد؛ اگر مشتری پولی داده است، جداگانه برگردانید.";

/** The one place of the page where an action of the server stands; its refusal has the same name. */
function placeOf(action: StaffAction): "amount" | "cancel" | "file" | "main" | "tracking" | null {
  return match(action)
    .with("design-review", "in-production", "awaiting-balance", "shipped", "delivered", () => "main" as const)
    // The server never offers it: the payment of the balance takes the order there.
    .with("ready-to-ship", () => null)
    .with("cancel", () => "cancel" as const)
    .with("add-adjustment", () => "amount" as const)
    .with("replace-file", () => "file" as const)
    .with("set-tracking-code", () => "tracking" as const)
    .exhaustive();
}

/** Whether the parcel is or was on its way, so that the carrier knows it. */
function wasSent(status: CustomOrderStaffView["order"]["status"]): boolean {
  return match(status)
    .with("shipped", "delivered", () => true)
    .with(
      "awaiting-deposit",
      "deposit-paid",
      "design-review",
      "in-production",
      "awaiting-balance",
      "ready-to-ship",
      "cancelled",
      "expired",
      () => false,
    )
    .exhaustive();
}

export type CustomOrderPanelViewProps = {
  /** Why no button may work now. */
  blocked: string | null;
  busy: boolean;
  /** Clears the refusal. */
  dismiss: () => void;
  filePreviews: Record<string, DownloadedFilePreview>;
  isAdmin: boolean;
  onDownloadFile: (fileId: CustomOrderStaffView["files"][number]["id"]) => void;
  refusal: PanelRefusal | null;
  run: RunPanelCall;
  view: CustomOrderStaffView;
};

/** What stands above the form of a custom order: the next step, the design, the account, the history and the workshop card. */
export function CustomOrderPanelView({
  blocked,
  busy,
  dismiss,
  filePreviews,
  isAdmin,
  onDownloadFile,
  refusal,
  run,
  view,
}: CustomOrderPanelViewProps) {
  const { actions, order, receiver, trackingRequired } = view;
  const { id: customOrderId, trackingCode: storedCode } = order;
  const codeId = useId();
  const [code, setCode] = useState(storedCode ?? "");
  const [codeError, setCodeError] = useState<string | null>(null);

  const places = actions.map(placeOf);
  const isPacked = order.status === "ready-to-ship";
  const canSaveCode = places.includes("tracking");
  // As on a normal order: without a code there is nothing to correct.
  const canCorrect = canSaveCode && !isPacked && storedCode !== null;
  const canCancel = places.includes("cancel");
  const canChangeAmount = places.includes("amount");
  const canReplaceFile = places.includes("file");
  const cancellation = usePanelBlock(dismiss, canCancel);
  const correction = usePanelBlock(dismiss, canCorrect);
  const amountChange = usePanelBlock(dismiss, canChangeAmount);

  const step = customOrderNextStep({
    balanceDue: view.balanceAmount - view.balancePaid,
    isAdmin,
    status: order.status,
    trackingRequired,
  });
  const mainAction = step.mainAction !== null && actions.includes(step.mainAction) ? step.mainAction : null;
  const asksCode = mainAction === "shipped";

  const isWaiting = busy || blocked !== null;
  const refusalAt = (place: string) => (refusal?.place === place ? refusal.text : null);

  /** The typed code as it is sent, or null after its sentence. The box then shows what was sent. */
  const readCode = (required: boolean): string | null => {
    const checked = checkTrackingCode(code, required);

    if (!checked.ok) {
      dismiss();
      setCodeError(checked.message);

      return null;
    }
    setCode(checked.code);

    return checked.code;
  };

  const goOn = (status: CustomOrderMainAction) => {
    // The server cannot forget a stored code: with an empty box the parcel would leave with it all the same.
    const trackingCode = asksCode ? readCode(trackingRequired || storedCode !== null) : "";

    if (trackingCode === null) return;
    void run(
      () => moveCustomOrder({ customOrderId, status, ...(trackingCode === "" ? {} : { trackingCode }) }),
      { done: mainSteps[status].done, place: "main" },
    );
  };

  const cancel = (reason: string) => {
    void run(
      () => cancelCustomOrder({ customOrderId, reason }),
      { conflict: sharedDeedTexts.cancelConflict, done: sharedDeedTexts.cancelled, place: "cancel" },
    );
  };

  const saveCode = (trackingCode: string) => run(
    () => saveTrackingCode({ customOrderId, trackingCode }),
    { done: sharedDeedTexts.codeSaved, place: "tracking" },
  );

  const saveCodeOnly = () => {
    const trackingCode = readCode(true);

    if (trackingCode !== null) void saveCode(trackingCode);
  };

  const changeAmount = (change: { amount: number; reason: string }) => run(
    () => addAdjustment({ ...change, customOrderId }),
    { done: "تغییر مبلغ ثبت شد.", place: "amount" },
  );

  const replaceFile = (replacement: FileReplacement) => run(
    () => replaceArtwork({ ...replacement, customOrderId }),
    { done: "فایل طرح عوض شد.", place: filePlaces.replace(replacement.placementCode) },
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

  const quietButtons = (
    <>
      <PanelButton
        disabled={isWaiting}
        kind="quiet"
        onClick={() => {
          window.print();
        }}
      >
        چاپ کارت کارگاه
      </PanelButton>
      {canCancel && (
        <CancelOrder
          block={cancellation}
          busy={isWaiting}
          consequence={CANCEL_CONSEQUENCE}
          onConfirm={cancel}
          reasonLabel="دلیل لغو (مشتری این متن را می‌بیند)"
          refusal={refusalAt("cancel")}
        />
      )}
      <TrackingCorrection
        block={correction}
        busy={isWaiting}
        canCorrect={canCorrect}
        code={storedCode}
        onSave={saveCode}
        refusal={refusalAt("tracking")}
        trackingUrl={wasSent(order.status) ? order.trackingUrl : null}
      />
    </>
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
            ...(amountChange.isOpen ? ["amount"] : []),
            ...drawnFilePlaces(view, canReplaceFile),
          ],
          refusal,
        })}
        quietButtons={quietButtons}
        receiver={isPacked ? receiver : undefined}
        sentence={step.sentence}
        status={{ label: customOrderStatusLabels[order.status], tone: statusTone("custom-orders", order.status) }}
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
            onSaveOnly={canSaveCode ? saveCodeOnly : undefined}
            required={trackingRequired}
            value={code}
          />
        )}
      </NextStepCard>
      <DesignCard
        busy={isWaiting}
        canReplaceFile={canReplaceFile}
        onDownloadFile={onDownloadFile}
        onReplaceFile={replaceFile}
        refusal={refusal}
        view={view}
      />
      <AccountCard
        block={amountChange}
        busy={isWaiting}
        canChange={canChangeAmount}
        onSave={changeAmount}
        refusal={refusalAt("amount")}
        view={view}
      />
      <CustomOrderEvents events={view.events} />
      <WorkshopPrintCard filePreviews={filePreviews} view={view} />
    </>
  );
}
