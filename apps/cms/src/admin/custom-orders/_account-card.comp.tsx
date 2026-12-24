"use client";

import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import { useEffect, useId, useState } from "react";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";

import { formatStaffDateTime, formatToman } from "@/shared/lib/staff-format.util";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { PanelReasonField } from "@/shared/ui/panel-reason-field.comp";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";
import { parseMoney } from "@nexload-sdk/persian/money";
import { stripInvisible } from "@nexload-sdk/persian/text";

/**
 * The typed change in toman, or null for a text that is no whole amount other than zero. The minus may stand on
 * either side: in a left-to-right box many people type it after a Persian amount.
 */
export function parseAdjustmentAmount(raw: string): number | null {
  const text = stripInvisible(raw).trim()
    .replaceAll("،", ",")
    .replaceAll(/[−–]/gu, "-");
  const signedText = /^[^-]+-$/u.test(text) ? `-${text.slice(0, -1)}` : text;
  const amount = parseMoney(signedText, "IRT")?.amount ?? 0;

  return amount === 0 ? null : amount;
}

function formatSignedToman(amount: number): string {
  return `${amount < 0 ? "-" : ""}${formatToman(Math.abs(amount))}`;
}

type AmountChange = { amount: number; reason: string };

type AmountFormProps = {
  busy: boolean;
  onClose: () => void;
  onSave: (change: AmountChange) => Promise<boolean>;
  refusal: string | null;
};

/** The open change of the amount. A refused one keeps what was typed. */
const AmountForm = ({ busy, onClose, onSave, refusal }: AmountFormProps) => {
  const id = useId();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [wrong, setWrong] = useState({ amount: false, reason: false });

  // The button that opened the form is gone, and the keyboard would start at the top of the page again.
  useEffect(() => document.getElementById(`${id}-amount`)?.focus(), [id]);

  const save = async () => {
    const parsed = parseAdjustmentAmount(amount);
    const trimmed = reason.trim();

    setWrong({ amount: parsed === null, reason: trimmed === "" });
    if (parsed === null || trimmed === "") return;
    if (await onSave({ amount: parsed, reason: trimmed })) onClose();
  };

  return (
    <div className="panel-block">
      <PanelTextField
        busy={busy}
        error={wrong.amount ? "مبلغ را به تومان وارد کنید؛ صفر قبول نیست." : null}
        help="برای کم کردن، عدد منفی وارد کنید."
        id={`${id}-amount`}
        label="مبلغ به تومان"
        onChange={(text) => {
          setAmount(text);
          setWrong((current) => ({ ...current, amount: false }));
        }}
        value={amount}
      />
      <PanelReasonField
        busy={busy}
        id={`${id}-reason`}
        isMissing={wrong.reason}
        label="دلیل تغییر مبلغ"
        onChange={(text) => {
          setReason(text);
          setWrong((current) => ({ ...current, reason: false }));
        }}
        value={reason}
      />
      {refusal && !wrong.amount && !wrong.reason && <p className="panel-error" role="alert">{refusal}</p>}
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
  const { close, isOpen, open, opener } = block;

  return (
    <section className="panel-card">
      <h2 className="panel-card__title" tabIndex={-1}>حساب سفارش</h2>
      <SummaryList
        rows={[
          { label: "مبلغ کل", value: formatSignedToman(balanceAmount + depositPaid) },
          { label: "پرداخت‌شده", value: formatToman(depositPaid + balancePaid) },
          { label: "باقی‌مانده", value: <strong>{formatSignedToman(balanceAmount - balancePaid)}</strong> },
        ]}
      />
      <Changes adjustments={adjustments} />
      {canChange && (isOpen ? <AmountForm busy={busy} onClose={close} onSave={onSave} refusal={refusal} /> : (
        <div className="panel-actions">
          <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>تغییر مبلغ</PanelButton>
        </div>
      ))}
    </section>
  );
}
