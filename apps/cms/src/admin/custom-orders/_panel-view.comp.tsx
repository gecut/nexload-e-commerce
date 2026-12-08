"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useState } from "react";
import { match, P } from "ts-pattern";

import { formatJalali } from "@nexload-sdk/persian/date";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { formatMoney, money } from "@nexload-sdk/persian/money";

import { CustomOrderEvents } from "./_events.comp";
import { customOrderOperationsClient } from "./_operations.adapter";
import { CustomOrderPlacements, type ReplaceFilePayload } from "./_placements.comp";
import { FabricNeedSection } from "./fabric-need.comp";
import { type DownloadedFilePreview, WorkshopPrintCard } from "./print-card.comp";

type CustomOrderId = CustomOrderStaffView["order"]["id"];
type CustomOrderPayment = CustomOrderStaffView["payments"][number];
type StaffAction = CustomOrderStaffView["actions"][number];
type TransitionTarget = Exclude<StaffAction, "add-adjustment" | "cancel" | "replace-file" | "set-tracking-code">;

function paymentPurposeLabel(purpose: CustomOrderPayment["purpose"]): string {
  return match(purpose)
    .with("deposit", () => "بیعانه")
    .with("balance", () => "تسویه")
    .with(null, () => "—")
    .exhaustive();
}

function paymentStatusLabel(status: CustomOrderPayment["status"]): string {
  return match(status)
    .with("pending", () => "در انتظار پرداخت")
    .with("paid", () => "پرداخت‌شده")
    .with("failed", () => "ناموفق")
    .with("partially-refunded", () => "بازپرداخت جزئی")
    .with("refunded", () => "بازپرداخت‌شده")
    .exhaustive();
}

export type RunCustomOrderOperation = (call: () => Promise<unknown>) => Promise<void>;

const transitionLabels = {
  "awaiting-balance": "ارسال برای تسویه حساب",
  delivered: "ثبت تحویل",
  "design-review": "شروع بررسی طرح",
  "in-production": "شروع تولید",
  "ready-to-ship": "آماده ارسال",
  shipped: "ثبت ارسال",
} as const satisfies Record<TransitionTarget, string>;

const statusLabels = {
  "awaiting-balance": "در انتظار تسویه حساب",
  "awaiting-deposit": "در انتظار پرداخت بیعانه",
  cancelled: "لغوشده",
  delivered: "تحویل‌شده",
  "deposit-paid": "بیعانه پرداخت‌شده",
  "design-review": "در حال بررسی طرح",
  expired: "منقضی‌شده",
  "in-production": "در حال تولید",
  "ready-to-ship": "آماده ارسال",
  shipped: "ارسال‌شده",
} as const satisfies Record<CustomOrderStaffView["order"]["status"], string>;

function formatSignedToman(amount: number): string {
  const formatted = formatMoney(money(Math.abs(amount), "IRT")) ?? String(Math.abs(amount));

  return amount < 0 ? `-${formatted}` : formatted;
}

function parseAdjustmentAmount(raw: string): number | null {
  const normalized = toEnglishDigits(raw.trim()).replaceAll(",", "");

  if (!/^-?\d+$/.test(normalized)) return null;
  const parsed = Number(normalized);

  if (!Number.isSafeInteger(parsed) || parsed === 0) return null;

  return parsed;
}

export type CustomOrderPanelViewProps = {
  busy: boolean;
  customOrderId: CustomOrderId;
  filePreviews: Record<string, DownloadedFilePreview>;
  onDownloadFile: (fileId: CustomOrderStaffView["files"][number]["id"]) => Promise<void>;
  refusal: string | null;
  run: RunCustomOrderOperation;
  view: CustomOrderStaffView;
};

/** Full staff view of a custom order: actions, fabric need, placements, totals, adjustments, events and print card. */
export const CustomOrderPanelView = ({
  busy,
  customOrderId,
  filePreviews,
  onDownloadFile,
  refusal,
  run,
  view,
}: CustomOrderPanelViewProps) => {
  const [trackingCode, setTrackingCode] = useState(view.order.trackingCode ?? "");
  const [cancelReason, setCancelReason] = useState("");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentError, setAdjustmentError] = useState<string | null>(null);

  const canAddAdjustment = view.actions.includes("add-adjustment");
  const canReplaceFile = view.actions.includes("replace-file");

  const runTransition = (status: TransitionTarget) => {
    const trimmedCode = trackingCode.trim();

    void run(() => customOrderOperationsClient().customOrders.transition({
      customOrderId,
      status,
      ...(status === "shipped" && trimmedCode !== "" ? { trackingCode: trimmedCode } : {}),
    }));
  };

  const submitAdjustment = () => {
    const parsed = parseAdjustmentAmount(adjustmentAmount);

    if (parsed === null) {
      setAdjustmentError("مبلغ تعدیل باید عدد صحیح غیرصفر (به تومان) باشد.");

      return;
    }
    if (adjustmentReason.trim() === "") {
      setAdjustmentError("دلیل تعدیل الزامی است.");

      return;
    }
    setAdjustmentError(null);
    void run(async () => {
      await customOrderOperationsClient().customOrders.addAdjustment({
        amount: parsed,
        customOrderId,
        reason: adjustmentReason.trim(),
      });
      setAdjustmentAmount("");
      setAdjustmentReason("");
    });
  };

  const handleReplaceFile = async (payload: ReplaceFilePayload) => {
    await run(() => customOrderOperationsClient().customOrders.replaceFile({
      customOrderId,
      file: {
        contentBase64: payload.contentBase64,
        filename: payload.filename,
        placementCode: payload.placementCode,
      },
      fileId: payload.fileId,
      reason: payload.reason,
    }));
  };

  return (
    <div className="custom-order-actions__body" style={{ display: "grid", gap: "16px" }}>
      <div style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "space-between" }}>
        <div>
          <strong>وضعیت:</strong> {statusLabels[view.order.status]}
          {" — "}
          <strong>مشتری:</strong> {view.customer.fullName} (<bdi dir="ltr">{view.customer.phone}</bdi>)
        </div>
        <button
          className="btn btn--style-secondary btn--size-small"
          onClick={() => window.print()}
          type="button"
        >
          چاپ کارت کارگاه
        </button>
      </div>

      <div className="custom-order-actions__buttons" style={{ display: "grid", gap: "8px" }}>
        {view.actions.map((action) => match(action)
          .with(
            P.union("design-review", "in-production", "awaiting-balance", "ready-to-ship", "delivered"),
            (target) => (
              <div key={target}>
                <button
                  className="btn btn--style-primary btn--size-small"
                  disabled={busy}
                  onClick={() => runTransition(target)}
                  type="button"
                >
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
                  <input
                    autoComplete="off"
                    dir="ltr"
                    id="custom-order-ship-tracking"
                    onChange={(event) => setTrackingCode(event.target.value)}
                    value={trackingCode}
                  />
                </>
              ) : null}
              <div>
                <button
                  className="btn btn--style-primary btn--size-small"
                  disabled={busy}
                  onClick={() => runTransition("shipped")}
                  type="button"
                >
                  {transitionLabels.shipped}
                </button>
              </div>
            </div>
          ))
          .with("set-tracking-code", () => (
            <div key="set-tracking-code" style={{ display: "grid", gap: "6px" }}>
              <label htmlFor="custom-order-tracking-code">ثبت / ویرایش کد رهگیری</label>
              <input
                autoComplete="off"
                dir="ltr"
                id="custom-order-tracking-code"
                onChange={(event) => setTrackingCode(event.target.value)}
                value={trackingCode}
              />
              <div>
                <button
                  className="btn btn--style-secondary btn--size-small"
                  disabled={busy || trackingCode.trim() === ""}
                  onClick={() => void run(() => customOrderOperationsClient().customOrders.setTrackingCode({
                    customOrderId,
                    trackingCode: trackingCode.trim(),
                  }))}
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
                  onClick={() => void run(() => customOrderOperationsClient().customOrders.cancel({
                    customOrderId,
                    reason: cancelReason.trim(),
                  }))}
                  type="button"
                >
                  لغو سفارش
                </button>
              </div>
            </div>
          ))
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

      <FabricNeedSection snapshot={view.configurationSnapshot} totalQuantity={view.order.totalQuantity} />

      <CustomOrderPlacements
        busy={busy}
        canReplaceFile={canReplaceFile}
        files={view.files}
        onDownloadFile={onDownloadFile}
        onReplaceFile={handleReplaceFile}
        placements={view.configurationSnapshot.placements}
      />

      <div className="custom-order-actions__finance" style={{ display: "grid", gap: "6px" }}>
        <h4>مبالغ، بیعانه و تعدیل‌ها</h4>
        <p style={{ margin: 0 }}>
          جمع کالا: {formatMoney(money(view.goodsTotal, "IRT"))}
          {" | "}
          ارسال ({view.shippingMethod.title}): {formatMoney(money(view.shippingAmount, "IRT"))}
          {" | "}
          تعدیل‌ها: {formatSignedToman(view.adjustmentTotal)}
        </p>
        <p style={{ margin: 0 }}>
          <strong>مبلغ کل سفارش:</strong> {formatMoney(money(view.order.orderTotal, "IRT"))}
          {" | "}
          <strong>بیعانه:</strong> {formatMoney(money(view.order.depositAmount, "IRT"))}
          {" (پرداخت‌شده: "}
          {formatMoney(money(view.depositPaid, "IRT"))}
          {") | "}
          <strong>مبلغ تسویه:</strong> {formatSignedToman(view.balanceAmount)}
        </p>

        {view.payments.length === 0 ? (
          <p style={{ margin: "4px 0 0" }}>پرداختی ثبت نشده است.</p>
        ) : (
          <table style={{ borderCollapse: "collapse", marginTop: "4px", width: "100%" }}>
            <thead>
              <tr>
                <th style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px", textAlign: "start" }}>بابت</th>
                <th style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px", textAlign: "start" }}>مبلغ</th>
                <th style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px", textAlign: "start" }}>وضعیت</th>
                <th style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px", textAlign: "start" }}>تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {view.payments.map((payment) => (
                <tr key={String(payment.id)}>
                  <td style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px" }}>
                    {paymentPurposeLabel(payment.purpose)}
                  </td>
                  <td style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px" }}>
                    {formatMoney(money(payment.amount, "IRT"))}
                  </td>
                  <td style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px" }}>
                    {paymentStatusLabel(payment.status)}
                  </td>
                  <td style={{ borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px" }}>
                    <time dateTime={payment.createdAt}>
                      {formatJalali(payment.createdAt, { format: "short", time: "short", timeZone: "Asia/Tehran" })}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {view.adjustments.length > 0 ? (
          <ul style={{ margin: "4px 0 0", paddingInlineStart: "18px" }}>
            {view.adjustments.map((adjustment) => (
              <li key={String(adjustment.id)}>
                {formatSignedToman(adjustment.amount)}
                {" — "}
                {adjustment.reason}
                {" ("}
                {adjustment.actorName}
                {" — "}
                {formatJalali(adjustment.createdAt, { format: "short", time: "short", timeZone: "Asia/Tehran" })}
                {")"}
              </li>
            ))}
          </ul>
        ) : null}

        {canAddAdjustment ? (
          <div style={{ border: "1px solid var(--theme-border-color)", borderRadius: "6px", display: "grid", gap: "6px", marginTop: "6px", padding: "10px" }}>
            <label htmlFor="custom-order-adjustment-amount">مبلغ تعدیل (تومان، مثبت یا منفی)</label>
            <input
              autoComplete="off"
              dir="ltr"
              id="custom-order-adjustment-amount"
              onChange={(event) => setAdjustmentAmount(event.target.value)}
              placeholder="-50000"
              value={adjustmentAmount}
            />
            <label htmlFor="custom-order-adjustment-reason">دلیل تعدیل (الزامی)</label>
            <input
              autoComplete="off"
              id="custom-order-adjustment-reason"
              maxLength={500}
              onChange={(event) => setAdjustmentReason(event.target.value)}
              value={adjustmentReason}
            />
            {adjustmentError ? <p role="alert">{adjustmentError}</p> : null}
            <div>
              <button
                className="btn btn--style-secondary btn--size-small"
                disabled={busy}
                onClick={submitAdjustment}
                type="button"
              >
                ثبت تعدیل
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {view.notes ? (
        <div>
          <h4>یادداشت مشتری</h4>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{view.notes}</p>
        </div>
      ) : null}

      <div>
        <h4>رویدادهای سفارش</h4>
        <CustomOrderEvents events={view.events} />
      </div>

      <WorkshopPrintCard filePreviews={filePreviews} view={view} />
    </div>
  );
};
