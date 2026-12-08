"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { match } from "ts-pattern";

import { formatMoney, money } from "@nexload-sdk/persian/money";

import type { RunCustomOrderOperation } from "./_panel.types";

import { CustomOrderAdjustmentForm } from "./_adjustment-form.comp";
import { formatAdminTimestamp } from "./_timestamp.util";

type CustomOrderPayment = CustomOrderStaffView["payments"][number];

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

function formatToman(amount: number): string {
  return formatMoney(money(amount, "IRT")) ?? String(amount);
}

function formatSignedToman(amount: number): string {
  const formatted = formatToman(Math.abs(amount));

  return amount < 0 ? `-${formatted}` : formatted;
}

const cellStyle = { borderBottom: "1px solid var(--theme-border-color)", padding: "4px 6px" } as const;
const headStyle = { ...cellStyle, textAlign: "start" } as const;

type PaymentsTableProps = { payments: CustomOrderPayment[] };

const PaymentsTable = ({ payments }: PaymentsTableProps) => (
  <table style={{ borderCollapse: "collapse", marginTop: "4px", width: "100%" }}>
    <thead>
      <tr>
        <th style={headStyle}>بابت</th>
        <th style={headStyle}>مبلغ</th>
        <th style={headStyle}>وضعیت</th>
        <th style={headStyle}>تاریخ</th>
      </tr>
    </thead>
    <tbody>
      {payments.map((payment) => (
        <tr key={String(payment.id)}>
          <td style={cellStyle}>{paymentPurposeLabel(payment.purpose)}</td>
          <td style={cellStyle}>{formatToman(payment.amount)}</td>
          <td style={cellStyle}>{paymentStatusLabel(payment.status)}</td>
          <td style={cellStyle}>
            <time dateTime={payment.createdAt}>{formatAdminTimestamp(payment.createdAt)}</time>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

export type CustomOrderMoneySectionProps = {
  busy: boolean;
  customOrderId: CustomOrderStaffView["order"]["id"];
  run: RunCustomOrderOperation;
  view: CustomOrderStaffView;
};

/** Totals, deposit, balance owed, balance paid and what remains, then the payments, adjustments and adjustment form. */
export const CustomOrderMoneySection = ({ busy, customOrderId, run, view }: CustomOrderMoneySectionProps) => (
  <div className="custom-order-actions__finance" style={{ display: "grid", gap: "6px" }}>
    <h4>مبالغ، بیعانه و تعدیل‌ها</h4>
    <p style={{ margin: 0 }}>
      جمع کالا: {formatToman(view.goodsTotal)}
      {" | "}
      ارسال ({view.shippingMethod.title}): {formatToman(view.shippingAmount)}
      {" | "}
      تعدیل‌ها: {formatSignedToman(view.adjustmentTotal)}
    </p>
    <p style={{ margin: 0 }}>
      <strong>مبلغ کل سفارش:</strong> {formatToman(view.order.orderTotal)}
      {" | "}
      <strong>بیعانه:</strong> {formatToman(view.order.depositAmount)}
      {" (پرداخت‌شده: "}
      {formatToman(view.depositPaid)}
      {")"}
    </p>
    <p style={{ margin: 0 }}>
      <strong>مبلغ تسویه:</strong> {formatSignedToman(view.balanceAmount)}
      {" | "}
      <strong>تسویهٔ پرداخت‌شده:</strong> {formatToman(view.balancePaid)}
      {" | "}
      <strong>مانده:</strong> {formatSignedToman(view.balanceAmount - view.balancePaid)}
    </p>

    {view.payments.length === 0
      ? <p style={{ margin: "4px 0 0" }}>پرداختی ثبت نشده است.</p>
      : <PaymentsTable payments={view.payments} />}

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
            {formatAdminTimestamp(adjustment.createdAt)}
            {")"}
          </li>
        ))}
      </ul>
    ) : null}

    {view.actions.includes("add-adjustment")
      ? <CustomOrderAdjustmentForm busy={busy} customOrderId={customOrderId} run={run} />
      : null}
  </div>
);
