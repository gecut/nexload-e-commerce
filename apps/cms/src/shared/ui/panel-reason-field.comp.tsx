import type { Ref } from "react";

import { usePanelBlocked } from "./panel-blocked.provider";

const REASON_LENGTH = 500;

type PanelReasonFieldProps = {
  busy: boolean;
  id: string;
  /** The deed was tried without a reason. */
  isMissing: boolean;
  label: string;
  onChange: (text: string) => void;
  ref?: Ref<HTMLTextAreaElement>;
  value: string;
};

/** The box for the reason of a deed. The parent trims the text, and sends nothing without one. */
export function PanelReasonField({ busy, id, isMissing, label, onChange, ref, value }: PanelReasonFieldProps) {
  const blocked = usePanelBlocked();

  return (
    <div className="panel-field">
      <label className="field-label" htmlFor={id}>{label}</label>
      {isMissing && <p className="panel-error" id={`${id}-error`} role="alert">دلیل را بنویسید.</p>}
      <textarea
        aria-describedby={isMissing ? `${id}-error` : undefined}
        aria-invalid={isMissing}
        className="panel-input"
        id={id}
        maxLength={REASON_LENGTH}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        readOnly={busy || blocked !== null}
        ref={ref}
        value={value}
      />
    </div>
  );
}
