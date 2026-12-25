"use client";

import { useEffect, useId, useState } from "react";

import { checkTrackingCode } from "@/shared/lib/tracking-code.util";

import type { PanelBlock } from "./panel-block.hook";

import { PanelButton } from "./panel-button.comp";
import { PanelTextField } from "./panel-text-field.comp";

type TrackingCodeFieldProps = {
  busy: boolean;
  /** Why the typed code was not sent. */
  error: string | null;
  help?: string;
  id: string;
  onChange: (text: string) => void;
  /** Saves the code without the shipping; the button for it stands there only with this. */
  onSaveOnly?: () => void;
  required: boolean;
  value: string;
};

/** The box for the tracking code. The parent checks the text with `checkTrackingCode` before it sends it. */
export function TrackingCodeField({ busy, onSaveOnly, required, ...field }: TrackingCodeFieldProps) {
  return (
    <PanelTextField
      {...field}
      action={onSaveOnly && <PanelButton disabled={busy} kind="quiet" onClick={onSaveOnly}>فقط ذخیره کد</PanelButton>}
      busy={busy}
      label={required ? "کد رهگیری" : "کد رهگیری (اختیاری)"}
    />
  );
}

type CorrectionFormProps = {
  busy: boolean;
  code: string | null;
  /** The words of the button that opened the form. */
  name: string;
  onClose: () => void;
  onSave: (code: string) => Promise<boolean>;
  refusal: string | null;
};

/** The open correction. It starts with the stored code each time it opens, or empty when there is none. */
const CorrectionForm = ({ busy, code, name, onClose, onSave, refusal }: CorrectionFormProps) => {
  const id = useId();
  const [text, setText] = useState(code ?? "");
  const [error, setError] = useState<string | null>(null);

  // The button that opened the field is gone, and the keyboard would start at the top of the page again.
  useEffect(() => document.getElementById(id)?.focus(), [id]);

  const save = async () => {
    const checked = checkTrackingCode(text, true);

    if (!checked.ok) {
      setError(checked.message);

      return;
    }
    if (checked.code === code || (await onSave(checked.code))) onClose();
  };

  return (
    <div aria-label={name} className="panel-block" role="group">
      <TrackingCodeField
        busy={busy}
        error={error}
        help="برای کد تازه، پیامکی به مشتری فرستاده نمی‌شود."
        id={id}
        onChange={(next) => {
          setText(next);
          setError(null);
        }}
        required
        value={text}
      />
      {refusal && !error && <p className="panel-error" role="alert">{refusal}</p>}
      <div className="panel-actions">
        <PanelButton disabled={busy} kind="quiet" onClick={() => void save()}>ذخیره کد</PanelButton>
        <PanelButton disabled={busy} kind="quiet" onClick={onClose} sendsNothing>انصراف</PanelButton>
      </div>
    </div>
  );
};

type TrackingCorrectionProps = {
  /** From `usePanelBlock` of the panel. */
  block: PanelBlock;
  busy: boolean;
  canCorrect: boolean;
  /** The stored code; without one the button offers to save the first. */
  code: string | null;
  /** Gives `true` when the code is saved; then the field closes. */
  onSave: (code: string) => Promise<boolean>;
  refusal: string | null;
  trackingUrl: string | null;
};

/** After the shipping: the link to the carrier and, behind a quiet button, the correction of the code. */
export function TrackingCorrection({
  block,
  busy,
  canCorrect,
  code,
  onSave,
  refusal,
  trackingUrl,
}: TrackingCorrectionProps) {
  const { close, isOpen, open, opener } = block;
  const name = code === null ? "ثبت کد رهگیری" : "اصلاح کد رهگیری";

  if (!canCorrect && !trackingUrl) return null;

  return (
    <div className="panel-block">
      {(trackingUrl || (canCorrect && !isOpen)) && (
        <div className="panel-actions">
          {trackingUrl && <a className="panel-link" href={trackingUrl} rel="noreferrer" target="_blank">پیگیری مرسوله</a>}
          {canCorrect && !isOpen && (
            <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>{name}</PanelButton>
          )}
        </div>
      )}
      {canCorrect && isOpen && (
        <CorrectionForm busy={busy} code={code} name={name} onClose={close} onSave={onSave} refusal={refusal} />
      )}
    </div>
  );
}
