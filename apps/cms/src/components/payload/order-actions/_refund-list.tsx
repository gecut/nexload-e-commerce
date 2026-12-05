"use client";

import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { Button } from "@payloadcms/ui";
import { useState } from "react";

import { parseJalaliDate } from "@nexload-sdk/persian/date";
import { formatMoney, money } from "@nexload-sdk/persian/money";

import { orderOperationsClient } from "./_operations-client";

type StaffRefund = z.output<typeof staffOrderViewSchema>["refunds"][number];

const refundStatusLabels = {
  paid: "پرداخت‌شده",
  pending: "در انتظار",
  rejected: "ردشده",
} as const satisfies Record<StaffRefund["status"], string>;

const refundCauseLabels = {
  "order-cancelled": "لغو سفارش",
  "other": "سایر",
  "return": "مرجوعی",
  "verification-incident": "رخداد پرداخت",
} as const satisfies Record<StaffRefund["cause"], string>;

/** Runs one operation, shows its refusal and reloads the view; the panel owns it. */
export type RunOperation = (call: () => Promise<unknown>) => Promise<void>;

type PendingRefundFormsProps = { busy: boolean; refundId: StaffRefund["id"]; run: RunOperation };

/** The settle and reject forms of one pending refund. */
const PendingRefundForms = ({ busy, refundId, run, }: PendingRefundFormsProps) => {
  const [transferReference, setTransferReference] = useState("");
  const [transferDate, setTransferDate] = useState("");
  const [note, setNote] = useState("");
  const [dateInvalid, setDateInvalid] = useState(false);

  const settle = () => {
    // An empty date means the transfer was made today.
    const transferredAt = transferDate.trim() === "" ? new Date() : parseJalaliDate(transferDate);

    setDateInvalid(transferredAt === null);
    if (transferredAt === null) return;
    void run(() => orderOperationsClient().payments.settleRefund({
      refundId,
      transferReference,
      transferredAt: transferredAt.toISOString(),
    }));
  };

  const reject = () => {
    void run(() => orderOperationsClient().payments.rejectRefund({ note, refundId, }));
  };

  return (
    <div className="order-actions__refund-forms">
      <label htmlFor={`refund-${refundId}-reference`}>شناسه انتقال</label>
      <input
        autoComplete="off"
        dir="ltr"
        id={`refund-${refundId}-reference`}
        maxLength={100}
        onChange={(event) => setTransferReference(event.target.value)}
        value={transferReference}
      />
      <label htmlFor={`refund-${refundId}-date`}>تاریخ انتقال (خالی یعنی امروز)</label>
      <input
        autoComplete="off"
        dir="ltr"
        id={`refund-${refundId}-date`}
        onChange={(event) => setTransferDate(event.target.value)}
        placeholder="1405/09/14"
        value={transferDate}
      />
      {dateInvalid ? <p role="alert">تاریخ معتبر نیست؛ آن را به شکل سال/ماه/روز بنویسید.</p> : null}
      <Button buttonStyle="primary" disabled={busy || transferReference.trim() === ""} onClick={settle} size="small">
        ثبت پرداخت بازپرداخت
      </Button>
      <label htmlFor={`refund-${refundId}-note`}>دلیل رد</label>
      <input
        autoComplete="off"
        id={`refund-${refundId}-note`}
        maxLength={500}
        onChange={(event) => setNote(event.target.value)}
        value={note}
      />
      <Button buttonStyle="secondary" disabled={busy || note.trim() === ""} onClick={reject} size="small">
        رد بازپرداخت
      </Button>
    </div>
  );
};

type RefundDestinationProps = { destination: NonNullable<StaffRefund["destination"]> };

/** Where a pending refund is to be paid; the customer may not have given it yet. */
const RefundDestination = ({ destination, }: RefundDestinationProps) => {
  if (!destination.sheba && !destination.cardNumber) return <p>مقصد بازپرداخت هنوز ثبت نشده است.</p>;

  return (
    <p>
      {destination.holderName ?? ""}
      {destination.sheba ? <> — شبا: <bdi dir="ltr">{destination.sheba}</bdi></> : null}
      {destination.cardNumber ? <> — کارت: <bdi dir="ltr">{destination.cardNumber}</bdi></> : null}
    </p>
  );
};

export type RefundListProps = { busy: boolean; refunds: StaffRefund[]; run: RunOperation };

/** The refunds of the order; a pending one shows its destination and the settle and reject forms. */
export const RefundList = ({ busy, refunds, run, }: RefundListProps) => {
  if (refunds.length === 0) return null;

  return (
    <ul className="order-actions__refunds">
      {refunds.map((refund) => (
        <li key={refund.id}>
          <p>
            {refund.amount === null ? "مبلغ نامشخص" : formatMoney(money(refund.amount, "IRT"))}
            {" — "}
            {refundCauseLabels[refund.cause]}
            {" — "}
            {refundStatusLabels[refund.status]}
            {refund.transferReference ? ` — شناسه انتقال: ${refund.transferReference}` : null}
          </p>
          {refund.destination ? <RefundDestination destination={refund.destination} /> : null}
          {refund.status === "pending" ? <PendingRefundForms busy={busy} refundId={refund.id} run={run} /> : null}
        </li>
      ))}
    </ul>
  );
};
