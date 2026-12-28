"use client";

import { orderReturnBounds } from "@repo/schema/returns/labels";

import type { PanelBlock } from "@/shared/ui/panel-block.hook";

import { ConfirmBlock } from "@/shared/ui/confirm-block.comp.client";
import { PanelButton } from "@/shared/ui/panel-button.comp";

const REPLY_LABEL = "پاسخ به مشتری (مشتری این متن را می‌بیند)";
const replyField = { maxLength: orderReturnBounds.staffReply.maxLength, missing: "پاسخ به مشتری را بنویسید." };

type DecisionProps = {
  /** From `usePanelBlock` of the panel. */
  block: PanelBlock;
  busy: boolean;
  onConfirm: (staffReply: string) => void;
  refusal: string | null;
};

/** The main button of a new request, and in its place the reply that an approval needs. */
export function ApproveReturn({ block, busy, onConfirm, refusal }: DecisionProps) {
  const { close, isOpen, open, opener } = block;

  if (!isOpen) return <PanelButton disabled={busy} kind="main" onClick={open} ref={opener}>تأیید درخواست</PanelButton>;

  return (
    <ConfirmBlock
      busy={busy}
      confirmKind="main"
      confirmLabel="بله، درخواست تأیید شود"
      consequence="به مشتری بگویید کالا را چطور بفرستد. با تأیید، هیچ پولی جابه‌جا نمی‌شود و موجودی کالا هم عوض نمی‌شود."
      onCancel={close}
      onConfirm={onConfirm}
      reasonField={replyField}
      reasonLabel={REPLY_LABEL}
      refusal={refusal}
    />
  );
}

/** The quiet button, and in its place the reply that a rejection needs. */
export function RejectReturn({ block, busy, onConfirm, refusal }: DecisionProps) {
  const { close, isOpen, open, opener } = block;

  if (!isOpen) return <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>رد درخواست</PanelButton>;

  return (
    <ConfirmBlock
      busy={busy}
      confirmLabel="بله، درخواست رد شود"
      consequence="این کار برگشت ندارد. مشتری تا پایان مهلت می‌تواند یک درخواست دیگر بفرستد."
      onCancel={close}
      onConfirm={onConfirm}
      reasonField={replyField}
      reasonLabel={REPLY_LABEL}
      refusal={refusal}
    />
  );
}
