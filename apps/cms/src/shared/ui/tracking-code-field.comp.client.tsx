"use client";

import { useEffect, useId, useState } from "react";

import { checkTrackingCode } from "@/shared/lib/tracking-code.util";

import { usePanelBlock } from "./panel-block.hook";
import { PanelButton } from "./panel-button.comp";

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
export function TrackingCodeField({
  busy,
  error,
  help,
  id,
  onChange,
  onSaveOnly,
  required,
  value,
}: TrackingCodeFieldProps) {
  const describedBy = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(" ");

  return (
    <div className="panel-field">
      <label className="field-label" htmlFor={id}>{required ? "کد رهگیری" : "کد رهگیری (اختیاری)"}</label>
      {error && <p className="panel-error" id={`${id}-error`} role="alert">{error}</p>}
      <div className="panel-field__line">
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={error !== null}
          autoCapitalize="none"
          autoComplete="off"
          className="panel-input"
          dir="ltr"
          id={id}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          readOnly={busy}
          spellCheck={false}
          type="text"
          value={value}
        />
        {onSaveOnly && <PanelButton disabled={busy} kind="quiet" onClick={onSaveOnly}>فقط ذخیره کد</PanelButton>}
      </div>
      {help && <p className="panel-note" id={`${id}-help`}>{help}</p>}
    </div>
  );
}

type CorrectionFormProps = {
  busy: boolean;
  code: string | null;
  onClose: () => void;
  onSave: (code: string) => Promise<boolean>;
  refusal: string | null;
};

/** The open correction. It starts with the stored code each time it opens. */
const CorrectionForm = ({ busy, code, onClose, onSave, refusal }: CorrectionFormProps) => {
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
    <div className="panel-block">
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
        <PanelButton disabled={busy} kind="quiet" onClick={onClose}>انصراف</PanelButton>
      </div>
    </div>
  );
};

type TrackingCorrectionProps = {
  busy: boolean;
  canCorrect: boolean;
  /** The stored code. */
  code: string | null;
  /** Clears the refusal. */
  dismiss: () => void;
  /** Gives `true` when the code is saved; then the field closes. */
  onSave: (code: string) => Promise<boolean>;
  refusal: string | null;
  trackingUrl: string | null;
};

/** After the shipping: the link to the carrier and, behind a quiet button, the correction of the code. */
export function TrackingCorrection({
  busy,
  canCorrect,
  code,
  dismiss,
  onSave,
  refusal,
  trackingUrl,
}: TrackingCorrectionProps) {
  const { close, isOpen, open, opener } = usePanelBlock(dismiss);

  if (!canCorrect && !trackingUrl && !refusal) return null;

  return (
    <div className="panel-block">
      {(trackingUrl || (canCorrect && !isOpen)) && (
        <div className="panel-actions">
          {trackingUrl && <a className="panel-link" href={trackingUrl} rel="noreferrer" target="_blank">پیگیری مرسوله</a>}
          {canCorrect && !isOpen && (
            <PanelButton disabled={busy} kind="quiet" onClick={open} ref={opener}>اصلاح کد رهگیری</PanelButton>
          )}
        </div>
      )}
      {canCorrect && isOpen && (
        <CorrectionForm busy={busy} code={code} onClose={close} onSave={onSave} refusal={refusal} />
      )}
      {/* The order may have moved on meanwhile: then the field is gone, and its sentence stays. */}
      {!canCorrect && refusal && <p className="panel-error" role="alert">{refusal}</p>}
    </div>
  );
}
