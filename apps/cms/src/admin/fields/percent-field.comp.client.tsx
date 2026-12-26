"use client";

import type { NumberFieldClientProps } from "payload";

import { FieldDescription, FieldError, FieldLabel, useField } from "@payloadcms/ui";
import { useState } from "react";

import { cn } from "@/shared/lib/class-names.util";

import {
  basisPointsToPercentText,
  percentRangeText,
  percentToBasisPoints,
  UNREADABLE_PERCENT,
} from "./percent-entry.util";

const DEFAULT_HELP = "مثلاً ۱۵ یعنی ۱۵ درصد.";
const LOWEST = 0;
const HIGHEST = 10_000;

type PercentValue = null | number | string | undefined;
// The typed text counts only while the form still holds the value that it gave.
type Draft = { text: string; value: PercentValue };

const storedText = (value: PercentValue) => (typeof value === "string" ? "" : basisPointsToPercentText(value));

/** A percent that staff type as a percent. The form and the database hold basis points: 1500 for 15 percent. */
export function PercentField({ field, path: pathFromProps, readOnly }: NumberFieldClientProps) {
  const { disabled, errorMessage, formSubmitted, path, setValue, showError, value } = useField<PercentValue>({
    potentiallyStalePath: pathFromProps,
  });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [left, setLeft] = useState(false);
  // Payload hands a custom field only the lock of the permissions, not `admin.readOnly`.
  const locked = Boolean(readOnly || field.admin?.readOnly);
  const { max = HIGHEST, min = LOWEST } = field;
  const isEmpty = value === null || value === undefined;
  const isBad = !isEmpty && (typeof value === "string" || value < min || value > max);
  // The server counts in basis points, so its sentence is shown only for an empty field.
  const message = isBad ? percentRangeText(min, max) : isEmpty ? errorMessage : undefined;
  const showMessage = Boolean(message) && !locked && (isBad ? left || formSubmitted : showError);
  const inputId = `field-${path.replaceAll(".", "__")}`;

  const change = (text: string) => {
    const next = percentToBasisPoints(text);

    setDraft({ text, value: next });
    setLeft(false);
    setValue(next);
  };

  const leave = () => {
    setLeft(true);
    if (value !== UNREADABLE_PERCENT) {
      setDraft(null);
    }
  };

  return (
    <div
      className={cn(
        "field-type text percent-field",
        field.admin?.className,
        showMessage && "error",
        (locked || disabled) && "read-only",
      )}
    >
      <FieldLabel htmlFor={inputId} label={field.label} path={path} required={field.required} />
      <div className="field-type__wrap">
        {showMessage && <FieldError message={message} path={path} showError />}
        <div className="percent-field__box">
          <input
            aria-invalid={showMessage}
            id={inputId}
            inputMode="decimal"
            name={path}
            onBlur={leave}
            onChange={(event) => { change(event.target.value); }}
            readOnly={locked || disabled}
            type="text"
            value={draft && draft.value === value ? draft.text : storedText(value)}
          />
          <span aria-hidden className="percent-field__sign">٪</span>
        </div>
        {!locked && <FieldDescription description={field.admin?.description ?? DEFAULT_HELP} path={path} />}
      </div>
    </div>
  );
}
