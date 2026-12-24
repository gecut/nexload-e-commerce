"use client";

import type { PanelBlock } from "./panel-block.hook";

import { ConfirmBlock } from "./confirm-block.comp.client";
import { PanelButton } from "./panel-button.comp";

type CancelOrderProps = {
  /** From `usePanelBlock` of the panel. */
  block: PanelBlock;
  busy: boolean;
  consequence: string;
  onConfirm: (reason: string) => void;
  /** Says who reads the reason. */
  reasonLabel: string;
  refusal: string | null;
};

/** The quiet button, and in its place the question before the cancel. */
export function CancelOrder({ block, busy, consequence, onConfirm, reasonLabel, refusal }: CancelOrderProps) {
  const { close, isOpen, open, opener } = block;

  if (!isOpen) return <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>لغو سفارش</PanelButton>;

  return (
    <ConfirmBlock
      busy={busy}
      confirmLabel="بله، سفارش لغو شود"
      consequence={consequence}
      onCancel={close}
      onConfirm={onConfirm}
      reasonLabel={reasonLabel}
      refusal={refusal}
    />
  );
}
