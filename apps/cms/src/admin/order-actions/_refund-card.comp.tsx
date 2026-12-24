"use client";

import type { staffOrderViewSchema } from "@repo/contracts/cms";
import type { z } from "zod";

import { refundCauseLabels, refundStatusLabels } from "@repo/schema/payments/refund-labels";
import { type ReactNode, useId, useState } from "react";

import type { PanelRefusal, RunPanelCall } from "@/shared/ui/staff-panel.hook";

import { formatStaffDate, formatToman } from "@/shared/lib/staff-format.util";
import { statusTone } from "@/shared/lib/status-tones.constants";
import { ConfirmBlock } from "@/shared/ui/confirm-block.comp.client";
import { usePanelBlock } from "@/shared/ui/panel-block.hook";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { PanelTextField } from "@/shared/ui/panel-text-field.comp";
import { SummaryList } from "@/shared/ui/summary-list.comp";
import { formatCardNumber, formatSheba } from "@nexload-sdk/persian/bank";

import { orderOperationsClient } from "./_operations.adapter";
import { checkSettlement } from "./_settlement-check.util";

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

type RefundDeedsProps = {
  /** All buttons wait. */
  busy: boolean;
  dismiss: () => void;
  refundId: RefundId;
  refusal: PanelRefusal | null;
  run: RunPanelCall;
};

/** What an admin does with an open refund: record the transfer, or reject it. */
const RefundDeeds = ({ busy, dismiss, refundId, refusal, run }: RefundDeedsProps) => {
  const id = useId();
  const [reference, setReference] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<{ dateError: string | null; referenceError: string | null } | null>(null);
  // The deeds go with the refund: it takes them as long as it is open.
  const { close, isOpen, open, opener } = usePanelBlock(dismiss, true);
  const places = refundPlaces(refundId);
  const refusalAt = (place: string) => (refusal?.place === place ? refusal.text : null);

  const settle = () => {
    const checked = checkSettlement({ date, reference }, new Date());

    if (!checked.ok) {
      dismiss();
      setErrors(checked);

      return;
    }
    const { transferReference, transferredAt } = checked;

    void run(
      () => orderOperationsClient().payments.settleRefund({ refundId, transferReference, transferredAt }),
      { conflict: SETTLE_CONFLICT, done: "واریز ثبت شد.", place: places.settle },
    );
  };

  const reject = (note: string) => {
    void run(
      () => orderOperationsClient().payments.rejectRefund({ note, refundId }),
      { done: "بازگشت وجه رد شد.", place: places.reject },
    );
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
      {refusalAt(places.settle) && <p className="panel-error" role="alert">{refusalAt(places.settle)}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="main" onClick={settle}>ثبت واریز</PanelButton>
        {isOpen ? (
          <ConfirmBlock
            busy={busy}
            confirmLabel="بله، بازگشت وجه رد شود"
            consequence="این کار برگشت ندارد و پولی به مشتری داده نمی‌شود."
            onCancel={close}
            onConfirm={reject}
            reasonLabel="دلیل رد"
            refusal={refusalAt(places.reject)}
          />
        ) : (
          <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>رد بازگشت وجه</PanelButton>
        )}
      </div>
    </>
  );
};

/** What the shop knows about a refund. A paid one has its receipt. */
function refundRows(refund: StaffRefund): { label: string; value: ReactNode }[] {
  const { amount, cause, status, transferReference, transferredAt } = refund;

  return [
    { label: "مبلغ", value: amount === null ? "—" : formatToman(amount) },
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
  blocked: string | null;
  busy: boolean;
  /** Clears the refusal. */
  dismiss: () => void;
  refunds: StaffRefund[];
  refusal: PanelRefusal | null;
  run: RunPanelCall;
};

/** The money that goes back to the customer of this order. Only for an admin, and only when there is a refund. */
export function RefundCard({ blocked, busy, dismiss, refunds, refusal, run }: RefundCardProps) {
  return (
    <section className="panel-card">
      <h2 className="panel-card__title" tabIndex={-1}>بازگشت وجه</h2>
      {refunds.map((refund) => (
        <div className="refund" key={refund.id}>
          <SummaryList rows={refundRows(refund)} />
          {refund.status === "pending" && (
            <>
              <Account destination={refund.destination} />
              <RefundDeeds
                busy={busy || blocked !== null}
                dismiss={dismiss}
                refundId={refund.id}
                refusal={refusal}
                run={run}
              />
            </>
          )}
        </div>
      ))}
    </section>
  );
}
