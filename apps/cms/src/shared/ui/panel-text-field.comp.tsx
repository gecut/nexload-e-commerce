import type { ReactNode } from "react";

import { usePanelBlocked } from "./panel-blocked.provider";

type PanelTextFieldProps = {
  /** Stands beside the box, such as a button that saves only this text. */
  action?: ReactNode;
  busy: boolean;
  /** Why the typed text was not sent. */
  error: string | null;
  help?: string;
  id: string;
  label: string;
  maxLength?: number;
  onChange: (text: string) => void;
  /** What the panel has read from the typed text; empty while it has read nothing. */
  reading?: string;
  value: string;
};

/** One line of an order panel for a code, a number or a date. Staff copy these, so the box is left to right. */
export function PanelTextField({ action, busy, error, help, id, label, maxLength, onChange, reading, value }: PanelTextFieldProps) {
  const blocked = usePanelBlocked();
  const describedBy = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(" ");

  return (
    <div className="panel-field">
      <label className="field-label" htmlFor={id}>{label}</label>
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
          maxLength={maxLength}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          readOnly={busy || blocked !== null}
          spellCheck={false}
          type="text"
          value={value}
        />
        {action}
      </div>
      {reading !== undefined && <p className="panel-field__reading" role="status">{reading}</p>}
      {help && <p className="panel-note" id={`${id}-help`}>{help}</p>}
    </div>
  );
}
