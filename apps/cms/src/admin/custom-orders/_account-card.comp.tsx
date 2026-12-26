"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useEffect, useId, useState } from "react";
import { match } from "ts-pattern";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";

import { formatStaffDateTime, formatToman } from "@/shared/lib/staff-format.util";
import { PanelBlockedNote } from "@/shared/ui/panel-blocked-note.comp";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { PanelReasonField } from "@/shared/ui/panel-reason-field.comp";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";

import { adjustmentReading, checkAdjustment, formatSignedToman } from "./_adjustment-check.util";

/** The button that opens the form of a change, and the name of the open form. */
const CHANGE = "تغییر مبلغ";

type AmountChange = { amount: number; reason: string };

type AmountFormProps = {
  busy: boolean;
  onClose: () => void;
  onSave: (change: AmountChange) => Promise<boolean>;
  refusal: string | null;
  /** The whole amount of the order now. */
  total: number;
};

/** The open change of the amount. A refused one keeps what was typed. Nobody can delete a saved one, so the form says what it has read. */
const AmountForm = ({ busy, onClose, onSave, refusal, total }: AmountFormProps) => {
  const id = useId();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);
  const [isReasonMissing, setIsReasonMissing] = useState(false);

  // The button that opened the form is gone, and the keyboard would start at the top of the page again.
  useEffect(() => document.getElementById(`${id}-amount`)?.focus(), [id]);

  const save = async () => {
    const checked = checkAdjustment(amount, total);
    const trimmed = reason.trim();

    setAmountError(checked.ok ? null : checked.message);
    setIsReasonMissing(trimmed === "");
    if (!checked.ok || trimmed === "") return;
    if (await onSave({ amount: checked.amount, reason: trimmed })) onClose();
  };

  return (
    <div aria-label={CHANGE} className="panel-block" role="group">
      <PanelTextField
        busy={busy}
        error={amountError}
        help="برای کم کردن، عدد منفی وارد کنید."
        id={`${id}-amount`}
        label="مبلغ به تومان"
        onChange={(text) => {
          setAmount(text);
          setAmountError(null);
        }}
        reading={adjustmentReading(amount, total)}
        value={amount}
      />
      <PanelReasonField
        busy={busy}
        id={`${id}-reason`}
        isMissing={isReasonMissing}
        label="دلیل تغییر مبلغ (مشتری این متن را می‌بیند)"
        onChange={(text) => {
          setReason(text);
          setIsReasonMissing(false);
        }}
        value={reason}
      />
      {refusal && !amountError && !isReasonMissing && <p className="panel-error" role="alert">{refusal}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="quiet" onClick={() => void save()}>ثبت تغییر مبلغ</PanelButton>
        <PanelButton disabled={busy} kind="quiet" onClick={onClose} sendsNothing>انصراف</PanelButton>
      </div>
    </div>
  );
};

type ChangesProps = { adjustments: CustomOrderStaffView["adjustments"] };

const Changes = ({ adjustments }: ChangesProps) => (
  <div>
    <h3 className="panel-card__subtitle">تغییرهای مبلغ</h3>
    {adjustments.length === 0 ? <p className="panel-note">مبلغ این سفارش تغییر نکرده است.</p> : (
      <ul className="panel-entries">
        {adjustments.map(({ actorName, amount, createdAt, id, reason }) => (
          <li key={id}>
            <p><strong>{formatSignedToman(amount)}</strong></p>
            <p>{reason}</p>
            <p className="panel-entries__meta">
              <span>{actorName}</span>
              <time dateTime={createdAt}>{formatStaffDateTime(createdAt)}</time>
            </p>
          </li>
        ))}
      </ul>
    )}
  </div>
);

/** Whether the customer may still pay the rest. Nobody pays for a closed order, and its deposit goes back by hand. */
function takesRest(status: CustomOrderStaffView["order"]["status"]): boolean {
  return match(status)
    .with(
      "awaiting-deposit",
      "deposit-paid",
      "design-review",
      "in-production",
      "awaiting-balance",
      "ready-to-ship",
      "shipped",
      "delivered",
      () => true,
    )
    .with("cancelled", "expired", () => false)
    .exhaustive();
}

export type AccountCardProps = {
  /** From `usePanelBlock` of the panel: the form of a change. */
  block: PanelBlock;
  /** A deed runs, and all buttons wait. */
  busy: boolean;
  canChange: boolean;
  /** Gives `true` when the change is saved; then the form closes. */
  onSave: (change: AmountChange) => Promise<boolean>;
  refusal: string | null;
  view: Pick<CustomOrderStaffView, "adjustments" | "balanceAmount" | "balancePaid" | "depositPaid" | "order">;
};

/** The money of a custom order: the whole amount, what is paid, what is left, and why the amount changed. */
export function AccountCard({ block, busy, canChange, onSave, refusal, view }: AccountCardProps) {
  const { adjustments, balanceAmount, balancePaid, depositPaid, order } = view;
  const total = balanceAmount + depositPaid;
  const { close, isOpen, open, opener } = block;

  return (
    <section className="panel-card">
      <h2 className="panel-card__title" tabIndex={-1}>حساب سفارش</h2>
      {canChange && <PanelBlockedNote />}
      <SummaryList
        rows={[
          { label: "مبلغ کل", value: formatSignedToman(total) },
          { label: "پرداخت‌شده", value: formatToman(depositPaid + balancePaid) },
          ...(takesRest(order.status)
            ? [{ label: "باقی‌مانده", value: <strong>{formatSignedToman(balanceAmount - balancePaid)}</strong> }]
            : []),
        ]}
      />
      <Changes adjustments={adjustments} />
      {canChange && (isOpen ? <AmountForm busy={busy} onClose={close} onSave={onSave} refusal={refusal} total={total} /> : (
        <div className="panel-actions">
          <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>{CHANGE}</PanelButton>
        </div>
      ))}
    </section>
  );
}
