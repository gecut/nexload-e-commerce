"use client";

import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { refundCauseLabels, refundStatusLabels } from "@repo/schema/payments/refund-labels";
import { type ComponentProps, type ReactNode, useId, useState } from "react";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";
import type { PanelRefusal, RunPanelCall } from "@/shared/ui/staff-panel.hook";

import { checkSettlement } from "@/shared/lib/settlement-check.util";
import { formatStaffDate, formatToman, NO_VALUE } from "@/shared/lib/staff-format.util";
import { statusTone } from "@/shared/lib/status-tones.constants";
import { ConfirmBlock } from "@/shared/ui/confirm-block.comp.client";
import { PanelBlockedNote } from "@/shared/ui/panel-blocked-note.comp";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { refusalAt } from "@/shared/ui/panel-notice.util";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";
import { formatCardNumber, formatSheba } from "@nexload-sdk/persian/bank";

import { rejectRefund, settleRefund } from "./_operations.adapter";

type StaffRefund = z.output<typeof staffOrderViewSchema>["refunds"][number];
type RefundId = StaffRefund["id"];

const REFERENCE_LENGTH = 100;
const SETTLE_CONFLICT = "ثبت نشد. یا این شماره پیگیری قبلاً ثبت شده، یا وضعیت بازگشت وجه عوض شده است.";

/** Where the two deeds of an open refund show their refusal. */
export function refundPlaces(refundId: RefundId): { reject: string; settle: string } {
  return { reject: `refund-${refundId}-reject`, settle: `refund-${refundId}-settle` };
}

type AccountProps = { destination: StaffRefund["destination"] };

/** Where the money goes. Staff copy the numbers into their bank, so these are Latin and left to right. */
const Account = ({ destination }: AccountProps) => {
  const { cardNumber, holderName, sheba } = destination ?? {};
  const rows: { label: string; value: ReactNode }[] = [];

  if (holderName) rows.push({ label: "نام صاحب حساب", value: holderName });
  if (sheba) rows.push({ label: "شماره شبا", value: <bdi dir="ltr">{formatSheba(sheba) ?? sheba}</bdi> });
  if (cardNumber) {
    rows.push({ label: "شماره کارت", value: <bdi dir="ltr">{formatCardNumber(cardNumber) ?? cardNumber}</bdi> });
  }

  return (
    <div>
      <h3 className="panel-card__subtitle">حساب مشتری برای بازگشت وجه</h3>
      {sheba || cardNumber
        ? <SummaryList rows={rows} />
        : <p className="refund__no-account">مشتری هنوز شماره شبا یا کارت نداده است. با او تماس بگیرید.</p>}
    </div>
  );
};

/** The question before a rejection. It is open for one refund at a time, and the view has to know whether it is. */
export type RefundRejection = { ask: (refundId: RefundId) => void; block: PanelBlock; refundId: RefundId | null };

type RefundDeedsProps = {
  /** A deed runs, and all buttons wait. */
  busy: boolean;
  dismiss: () => void;
  orderedAt: string;
  refundId: RefundId;
  refusal: PanelRefusal | null;
  rejection: RefundRejection;
  run: RunPanelCall;
};

/** What an admin does with an open refund: record the transfer, or reject it. */
const RefundDeeds = ({ busy, dismiss, orderedAt, refundId, refusal, rejection, run }: RefundDeedsProps) => {
  const id = useId();
  const [reference, setReference] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<{ dateError: string | null; referenceError: string | null } | null>(null);
  const { close, isOpen, opener } = rejection.block;
  const isAsked = rejection.refundId === refundId;
  const places = refundPlaces(refundId);

  const settle = () => {
    const checked = checkSettlement({ date, reference }, { earliest: orderedAt, now: new Date() });

    if (!checked.ok) {
      dismiss();
      setErrors(checked);

      return;
    }
    const { transferReference, transferredAt } = checked;

    void run(
      () => settleRefund({ refundId, transferReference, transferredAt }),
      { conflict: SETTLE_CONFLICT, done: "واریز ثبت شد.", place: places.settle },
    );
  };

  const reject = (note: string) => {
    void run(() => rejectRefund({ note, refundId }), { done: "بازگشت وجه رد شد.", place: places.reject });
  };

  return (
    <>
      <PanelTextField
        busy={busy}
        error={errors?.referenceError ?? null}
        id={`${id}-reference`}
        label="شماره پیگیری واریز"
        maxLength={REFERENCE_LENGTH}
        onChange={(text) => {
          setReference(text);
          setErrors((current) => current && { ...current, referenceError: null });
        }}
        value={reference}
      />
      <PanelTextField
        busy={busy}
        error={errors?.dateError ?? null}
        help="اگر خالی بماند، تاریخ امروز ثبت می‌شود."
        id={`${id}-date`}
        label="تاریخ واریز"
        onChange={(text) => {
          setDate(text);
          setErrors((current) => current && { ...current, dateError: null });
        }}
        value={date}
      />
      <p className="panel-note">بعد از ثبت، دیگر نمی‌توانید آن را تغییر دهید.</p>
      {refusalAt(refusal, places.settle) && <p className="panel-error" role="alert">{refusalAt(refusal, places.settle)}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="main" onClick={settle}>ثبت واریز</PanelButton>
        {isAsked && isOpen ? (
          <ConfirmBlock
            busy={busy}
            confirmLabel="بله، بازگشت وجه رد شود"
            consequence="این کار برگشت ندارد و پولی به مشتری داده نمی‌شود."
            onCancel={close}
            onConfirm={reject}
            reasonLabel="دلیل رد"
            refusal={refusalAt(refusal, places.reject)}
          />
        ) : (
          <PanelButton
            disabled={busy}
            kind="quiet"
            onClick={() => {
              rejection.ask(refundId);
            }}
            ref={isAsked ? opener : undefined}
          >
            رد بازگشت وجه
          </PanelButton>
        )}
      </div>
    </>
  );
};

/** What the shop knows about a refund. A paid one has its receipt. The row of the amount gets the `id`. */
function refundRows(refund: StaffRefund, id: string): ComponentProps<typeof SummaryList>["rows"] {
  const { amount, cause, status, transferReference, transferredAt } = refund;

  return [
    { id, label: "مبلغ", value: amount === null ? NO_VALUE : formatToman(amount) },
    { label: "علت", value: refundCauseLabels[cause] },
    {
      label: "وضعیت",
      value: (
        <span className={`status-label status-label--${statusTone("order-refunds", status)}`}>{refundStatusLabels[status]}</span>
      ),
    },
    ...(transferReference ? [{ label: "شماره پیگیری واریز", value: <bdi dir="ltr">{transferReference}</bdi> }] : []),
    ...(transferredAt ? [{ label: "تاریخ واریز", value: formatStaffDate(transferredAt) }] : []),
  ];
}

export type RefundCardProps = {
  busy: boolean;
  /** Clears the refusal. */
  dismiss: () => void;
  /** No transfer is older than the order. */
  orderedAt: string;
  refunds: StaffRefund[];
  refusal: PanelRefusal | null;
  rejection: RefundRejection;
  run: RunPanelCall;
};

/** The money that goes back to the customer of this order. Only for an admin, and only when there is a refund. */
export function RefundCard({
  busy,
  dismiss,
  orderedAt,
  refunds,
  refusal,
  rejection,
  run,
}: RefundCardProps) {
  const id = useId();

  return (
    <section className="panel-card">
      <h2 className="panel-card__title" tabIndex={-1}>بازگشت وجه</h2>
      {refunds.some(({ status }) => status === "pending") && <PanelBlockedNote />}
      {refunds.map((refund) => (
        <div aria-labelledby={`${id}-${refund.id}`} className="refund" key={refund.id} role="group">
          <SummaryList rows={refundRows(refund, `${id}-${refund.id}`)} />
          {refund.status === "pending" && (
            <>
              <Account destination={refund.destination} />
              <RefundDeeds
                busy={busy}
                dismiss={dismiss}
                orderedAt={orderedAt}
                refundId={refund.id}
                refusal={refusal}
                rejection={rejection}
                run={run}
              />
            </>
          )}
        </div>
      ))}
    </section>
  );
}
