"use client";

import { useEffect, useId, useRef, useState } from "react";

import { PanelButton } from "./panel-button.comp";
import { PanelReasonField } from "./panel-reason-field.comp";

type ConfirmBlockProps = {
  busy: boolean;
  /** Names the deed: «بله، سفارش لغو شود». */
  confirmLabel: string;
  /** What happens then. */
  consequence: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
  reasonLabel: string;
  refusal: string | null;
};

/** Asks before a deed that has no way back, and takes its reason. The parent draws it only while the question is open, with `usePanelBlock`. */
export function ConfirmBlock({
  busy,
  confirmLabel,
  consequence,
  onCancel,
  onConfirm,
  reasonLabel,
  refusal,
}: ConfirmBlockProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [reason, setReason] = useState("");
  const [isReasonMissing, setIsReasonMissing] = useState(false);

  // The button that opened the question is gone, and the keyboard would start at the top of the page again.
  useEffect(() => field.current?.focus(), []);

  const confirm = () => {
    const trimmed = reason.trim();

    setIsReasonMissing(trimmed === "");
    if (trimmed !== "") onConfirm(trimmed);
  };

  return (
    <div aria-labelledby={`${id}-consequence`} className="panel-block" role="group">
      <p id={`${id}-consequence`}>{consequence}</p>
      <PanelReasonField
        busy={busy}
        id={id}
        isMissing={isReasonMissing}
        label={reasonLabel}
        onChange={(text) => {
          setReason(text);
          setIsReasonMissing(false);
        }}
        ref={field}
        value={reason}
      />
      {refusal && !isReasonMissing && <p className="panel-error" role="alert">{refusal}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="danger" onClick={confirm}>{confirmLabel}</PanelButton>
        <PanelButton disabled={busy} kind="quiet" onClick={onCancel} sendsNothing>انصراف</PanelButton>
      </div>
    </div>
  );
}
