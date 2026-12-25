"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useEffect, useId, useState } from "react";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";

import { formatStaffDateTime, formatToman } from "@/shared/lib/staff-format.util";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { PanelReasonField } from "@/shared/ui/panel-reason-field.comp";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";
import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { parseMoney } from "@nexload-sdk/persian/money";
import { stripInvisible } from "@nexload-sdk/persian/text";

/** Digits alone, or in groups of three. In every other place a comma may mean a fraction, as in «125,5». */
const WHOLE_AMOUNT = /^(?:\d+|\d{1,3}(?:[,٬،\s]\d{3})+)$/u;

/**
 * The typed change in toman, or null for a text that is no whole amount other than zero. The minus may stand on
 * either side: in a left-to-right box many people type it after a Persian amount.
 */
export function parseAdjustmentAmount(raw: string): number | null {
  const text = toEnglishDigits(stripInvisible(raw)).trim()
    .replaceAll(/[−–]/gu, "-");
  const digits = text.replace(/^-|-$/u, "").trim();

  if (!WHOLE_AMOUNT.test(digits)) return null;
  const amount = parseMoney(digits.replaceAll(/\D/gu, ""), "IRT")?.amount ?? 0;

  if (amount === 0) return null;

  return text.includes("-") ? -amount : amount;
}

/** The change as it is sent, or the sentence that says what is wrong with it. No order costs less than nothing. */
export function checkAdjustment(
  raw: string,
  total: number,
): { amount: number; ok: true } | { message: string; ok: false } {
  const amount = parseAdjustmentAmount(raw);

  if (amount === null) return { message: "مبلغ را به تومان وارد کنید؛ صفر قبول نیست.", ok: false };
  if (amount < 0 && total + amount < 0) return { message: "این مبلغ از کل مبلغ سفارش بیشتر است.", ok: false };

  return { amount, ok: true };
}

function formatSignedToman(amount: number): string {
  return `${amount < 0 ? "-" : ""}${formatToman(Math.abs(amount))}`;
}

/** What stands below the box while a person types: the change that would be sent, or nothing. */
export function adjustmentReading(raw: string, total: number): string {
  const checked = checkAdjustment(raw, total);

  return checked.ok ? `مبلغی که ثبت می‌شود: ${formatSignedToman(checked.amount)}` : "";
}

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
    <div className="panel-block">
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
        <PanelButton disabled={busy} kind="quiet" onClick={onClose}>انصراف</PanelButton>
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

export type AccountCardProps = {
  /** From `usePanelBlock` of the panel: the form of a change. */
  block: PanelBlock;
  /** All buttons wait. */
  busy: boolean;
  canChange: boolean;
  /** Gives `true` when the change is saved; then the form closes. */
  onSave: (change: AmountChange) => Promise<boolean>;
  refusal: string | null;
  view: Pick<CustomOrderStaffView, "adjustments" | "balanceAmount" | "balancePaid" | "depositPaid">;
};

/** The money of a custom order: the whole amount, what is paid, what is left, and why the amount changed. */
export function AccountCard({ block, busy, canChange, onSave, refusal, view }: AccountCardProps) {
  const { adjustments, balanceAmount, balancePaid, depositPaid } = view;
  const total = balanceAmount + depositPaid;
  const { close, isOpen, open, opener } = block;

  return (
    <section className="panel-card">
      <h2 className="panel-card__title" tabIndex={-1}>حساب سفارش</h2>
      <SummaryList
        rows={[
          { label: "مبلغ کل", value: formatSignedToman(total) },
          { label: "پرداخت‌شده", value: formatToman(depositPaid + balancePaid) },
          { label: "باقی‌مانده", value: <strong>{formatSignedToman(balanceAmount - balancePaid)}</strong> },
        ]}
      />
      <Changes adjustments={adjustments} />
      {canChange && (isOpen ? <AmountForm busy={busy} onClose={close} onSave={onSave} refusal={refusal} total={total} /> : (
        <div className="panel-actions">
          <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>تغییر مبلغ</PanelButton>
        </div>
      ))}
    </section>
  );
}
