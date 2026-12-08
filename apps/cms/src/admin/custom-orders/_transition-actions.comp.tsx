"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useState } from "react";
import { match, P } from "ts-pattern";

import type { RunCustomOrderOperation } from "./_panel.types";

import { customOrderOperationsClient } from "./_operations.adapter";

type StaffAction = CustomOrderStaffView["actions"][number];
type TransitionTarget = Exclude<StaffAction, "add-adjustment" | "cancel" | "replace-file" | "set-tracking-code">;

const transitionLabels = {
  "awaiting-balance": "ارسال برای تسویه حساب",
  delivered: "ثبت تحویل",
  "design-review": "شروع بررسی طرح",
  "in-production": "شروع تولید",
  "ready-to-ship": "آماده ارسال",
  shipped: "ثبت ارسال",
} as const satisfies Record<TransitionTarget, string>;

export type CustomOrderTransitionActionsProps = {
  busy: boolean;
  customOrderId: CustomOrderStaffView["order"]["id"];
  refusal: string | null;
  run: RunCustomOrderOperation;
  view: CustomOrderStaffView;
};

/** The lifecycle moves the staff member may make now, the tracking code, the cancel with reason and the last refusal. */
export const CustomOrderTransitionActions = ({ busy, customOrderId, refusal, run, view }: CustomOrderTransitionActionsProps) => {
  const [trackingCode, setTrackingCode] = useState(view.order.trackingCode ?? "");
  const [cancelReason, setCancelReason] = useState("");
  const operations = () => customOrderOperationsClient().customOrders;

  const runTransition = (status: TransitionTarget) => {
    const trimmedCode = trackingCode.trim();

    void run(() => operations().transition({
      customOrderId,
      status,
      ...(status === "shipped" && trimmedCode !== "" ? { trackingCode: trimmedCode } : {}),
    }));
  };

  const trackingInput = (id: string) => (
    <input autoComplete="off" dir="ltr" id={id} onChange={(event) => setTrackingCode(event.target.value)} value={trackingCode} />
  );

  return (
    <div className="custom-order-actions__buttons" style={{ display: "grid", gap: "8px" }}>
      {view.actions.map((action) => match(action)
        .with(
          P.union("design-review", "in-production", "awaiting-balance", "ready-to-ship", "delivered"),
          (target) => (
            <div key={target}>
              <button className="btn btn--style-primary btn--size-small" disabled={busy} onClick={() => runTransition(target)} type="button">
                {transitionLabels[target]}
              </button>
            </div>
          ),
        )
        .with("shipped", () => (
          <div key="shipped" style={{ display: "grid", gap: "6px" }}>
            {view.trackingRequired ? (
              <>
                <label htmlFor="custom-order-ship-tracking">کد رهگیری مرسوله</label>
                {trackingInput("custom-order-ship-tracking")}
              </>
            ) : null}
            <div>
              <button className="btn btn--style-primary btn--size-small" disabled={busy} onClick={() => runTransition("shipped")} type="button">
                {transitionLabels.shipped}
              </button>
            </div>
          </div>
        ))
        .with("set-tracking-code", () => (
          <div key="set-tracking-code" style={{ display: "grid", gap: "6px" }}>
            <label htmlFor="custom-order-tracking-code">ثبت / ویرایش کد رهگیری</label>
            {trackingInput("custom-order-tracking-code")}
            <div>
              <button
                className="btn btn--style-secondary btn--size-small"
                disabled={busy || trackingCode.trim() === ""}
                onClick={() => void run(() => operations().setTrackingCode({ customOrderId, trackingCode: trackingCode.trim(), }))}
                type="button"
              >
                ثبت کد رهگیری
              </button>
            </div>
          </div>
        ))
        .with("cancel", () => (
          <div key="cancel" style={{ display: "grid", gap: "6px" }}>
            <label htmlFor="custom-order-cancel-reason">دلیل لغو سفارش</label>
            <input
              autoComplete="off"
              id="custom-order-cancel-reason"
              maxLength={500}
              onChange={(event) => setCancelReason(event.target.value)}
              value={cancelReason}
            />
            <div>
              <button
                className="btn btn--style-secondary btn--size-small"
                disabled={busy || cancelReason.trim() === ""}
                onClick={() => void run(() => operations().cancel({ customOrderId, reason: cancelReason.trim(), }))}
                type="button"
              >
                لغو سفارش
              </button>
            </div>
          </div>
        ))
        // The money section and the placements own these two writes.
        .with(P.union("add-adjustment", "replace-file"), () => null)
        .exhaustive())}

      {view.order.trackingCode ? (
        <p style={{ margin: 0 }}>
          <strong>کد رهگیری فعلی:</strong> <bdi dir="ltr">{view.order.trackingCode}</bdi>
          {view.order.trackingUrl ? (
            <>
              {" — "}
              <a href={view.order.trackingUrl} rel="noreferrer" target="_blank">پیگیری مرسوله</a>
            </>
          ) : null}
        </p>
      ) : null}

      {refusal ? <p role="alert">{refusal}</p> : null}
    </div>
  );
};
