"use client";

import type { StaffReturnView } from "@repo/contracts/cms";

import { returnReasonLabels, returnStatusLabels } from "@repo/schema/returns/labels";
import { useState } from "react";

import type { PanelRefusal, RunPanelCall } from "@/shared/ui/staff-panel.hook";

import {
  formatStaffDate,
  formatStaffDateTime,
  formatStaffMobile,
  formatStaffNumber,
  formatToman,
  NO_VALUE,
} from "@/shared/lib/staff-format.util";
import { statusTone } from "@/shared/lib/status-tones.constants";
import { NextStepCard } from "@/shared/ui/next-step-card.comp.client";
import { usePanelBlock } from "@/shared/ui/panel-block.hook";
import { PanelBlockedProvider } from "@/shared/ui/panel-blocked.provider";
import { PanelButton } from "@/shared/ui/panel-button.comp";
import { panelNotice, refusalAt } from "@/shared/ui/panel-notice.util";
import { SummaryList } from "@/shared/ui/summary-list.comp";

import type { ReturnPhotoUrls } from "./_photos.hook";

import { checkClose, type CloseErrors, type CloseFields } from "./_close-check.util";
import { CloseForm } from "./_close-form.comp";
import { ApproveReturn, RejectReturn } from "./_decision.comp";
import { returnNextStep } from "./_next-step.util";
import { approveReturn, closeReturn, rejectReturn } from "./_operations.adapter";
import { ReturnPhotos } from "./_photos.comp";

const CONFLICT = "ثبت نشد؛ وضعیت این درخواست عوض شده است. دوباره نگاه کنید.";
const MONEY_CONFLICT = "ثبت نشد. یا این شماره پیگیری قبلاً ثبت شده، یا مبلغ از پول قابل بازگشت بیشتر است، یا وضعیت درخواست عوض شده است.";
const EMPTY_CLOSE: CloseFields = { amount: "", date: "", outcome: "", reference: "" };

/** Which person did it and when, or a dash while it has not happened. */
const deedOf = (name: string | null, at: string | null) => (
  at === null ? NO_VALUE : [name, formatStaffDateTime(at)].filter(Boolean).join("، ")
);

type RefundRowsProps = Pick<StaffReturnView, "refund">;

/** The money that was recorded at the end. Only an admin gets it. */
function refundRows({ refund }: RefundRowsProps) {
  if (!refund) return [];

  return [
    { label: "پولی که برگشت", value: refund.amount === null ? NO_VALUE : formatToman(refund.amount) },
    { label: "شماره پیگیری واریز", value: <bdi dir="ltr">{refund.transferReference ?? NO_VALUE}</bdi> },
    { label: "تاریخ واریز", value: refund.transferredAt ? formatStaffDate(refund.transferredAt) : NO_VALUE },
  ];
}

export type ReturnPanelViewProps = {
  /** Why no button may work now. */
  blocked: string | null;
  busy: boolean;
  /** Clears the refusal. */
  dismiss: () => void;
  photoUrls: ReturnPhotoUrls;
  refusal: PanelRefusal | null;
  run: RunPanelCall;
  view: StaffReturnView;
};

/** What stands above the form of a request: the next step with its buttons, what the customer asks and what the shop has answered. */
export function ReturnPanelView({ blocked, busy, dismiss, photoUrls, refusal, run, view }: ReturnPanelViewProps) {
  const { actions, closedByName, customer, decidedByName, line, order, request } = view;
  const returnId = request.id;
  const refundableAmount = view.refundableAmount ?? 0;
  const canApprove = actions.includes("approve");
  const canReject = actions.includes("reject");
  const canClose = actions.includes("close");
  const approval = usePanelBlock(dismiss, canApprove);
  const rejection = usePanelBlock(dismiss, canReject);
  const money = usePanelBlock(dismiss, canClose && refundableAmount > 0);
  const [fields, setFields] = useState<CloseFields>(EMPTY_CLOSE);
  const [errors, setErrors] = useState<CloseErrors>({});
  const step = returnNextStep(view);

  const approve = (staffReply: string) => {
    void run(() => approveReturn({ returnId, staffReply }), { conflict: CONFLICT, done: "درخواست تأیید شد.", place: "approve" });
  };

  const reject = (staffReply: string) => {
    void run(() => rejectReturn({ returnId, staffReply }), { conflict: CONFLICT, done: "درخواست رد شد.", place: "reject" });
  };

  const close = () => {
    const checked = checkClose({ ...fields, isMoneyBack: money.isOpen }, { earliest: request.createdAt, now: new Date(), refundableAmount });

    if (!checked.ok) {
      dismiss();
      setErrors(checked.errors);

      return;
    }
    const { input } = checked;

    void run(
      () => closeReturn({ ...input, returnId }),
      { conflict: input.refund ? MONEY_CONFLICT : CONFLICT, done: "درخواست بسته شد.", place: "main" },
    );
  };

  return (
    <PanelBlockedProvider blocked={blocked}>
      <NextStepCard
        createdAt={request.createdAt}
        createdLabel="ثبت درخواست"
        followUp={step.followUp}
        mainButton={canApprove
          ? <ApproveReturn block={approval} busy={busy} onConfirm={approve} refusal={refusalAt(refusal, "approve")} />
          : canClose && <PanelButton disabled={busy} kind="main" onClick={close}>بستن درخواست</PanelButton>}
        notice={panelNotice({
          drawnPlaces: [...(approval.isOpen ? ["approve"] : []), ...(rejection.isOpen ? ["reject"] : [])],
          refusal,
        })}
        quietButtons={canReject && (
          <RejectReturn block={rejection} busy={busy} onConfirm={reject} refusal={refusalAt(refusal, "reject")} />
        )}
        sentence={step.sentence}
        status={{ label: returnStatusLabels[request.status], tone: statusTone("order-returns", request.status) }}
      >
        {canClose && (
          <CloseForm
            busy={busy}
            errors={errors}
            fields={fields}
            line={line}
            money={money}
            onChange={(field, text) => {
              setFields((current) => ({ ...current, [field]: text }));
              setErrors((current) => ({ ...current, [field]: undefined }));
            }}
            refundableAmount={refundableAmount}
          />
        )}
      </NextStepCard>
      <section className="panel-card">
        <h2 className="panel-card__title" tabIndex={-1}>درخواست مشتری</h2>
        <SummaryList
          rows={[
            { label: "شماره سفارش", value: <bdi dir="ltr">{order.number}</bdi> },
            { label: "نام مشتری", value: customer.name },
            { label: "شماره موبایل", value: <bdi dir="ltr">{formatStaffMobile(customer.mobile)}</bdi> },
            { label: "کالا", value: [request.item.title, request.item.variantTitle].filter(Boolean).join("، ") },
            { label: "کد کالا", value: <bdi dir="ltr">{line.sku}</bdi> },
            {
              label: "تعداد",
              value: `${formatStaffNumber(request.quantity)} از ${formatStaffNumber(line.quantity)}`,
            },
            { label: "دلیل", value: returnReasonLabels[request.reason] },
            { label: "توضیح مشتری", value: request.description },
          ]}
        />
        <ReturnPhotos photoIds={request.photoIds} urls={photoUrls} />
      </section>
      <section className="panel-card">
        <h2 className="panel-card__title" tabIndex={-1}>پاسخ فروشگاه</h2>
        <SummaryList
          rows={[
            { label: "پاسخ به مشتری", value: request.staffReply ?? NO_VALUE },
            { label: "تصمیم", value: deedOf(decidedByName, request.decidedAt) },
            { label: "نتیجه", value: request.outcome ?? NO_VALUE },
            { label: "پایان کار", value: deedOf(closedByName, request.closedAt) },
            ...refundRows(view),
          ]}
        />
      </section>
    </PanelBlockedProvider>
  );
}
