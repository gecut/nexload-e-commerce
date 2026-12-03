"use client";

import type { NumberFieldClientProps } from "payload";

import { FieldDescription, FieldLabel, useField } from "@payloadcms/ui";
import { useEffect, useState } from "react";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function normalizeDigits(value: string): string {
  return [...value]
    .map((character) => {
      const persianIndex = PERSIAN_DIGITS.indexOf(character);

      if (persianIndex >= 0) return String(persianIndex);
      const arabicIndex = ARABIC_DIGITS.indexOf(character);

      return arabicIndex >= 0 ? String(arabicIndex) : character;
    })
    .join("")
    .replace("٫", ".");
}

function displayPercentage(value: number): string {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
    useGrouping: false,
  }).format(value / 100);
}

function toBasisPoints(value: string): number | null {
  const normalized = normalizeDigits(value.trim());

  if (!/^\d+(?:\.\d{1,2})?$/u.test(normalized)) return null;

  const percentage = Number(normalized);

  if (!Number.isFinite(percentage) || percentage < 0.01 || percentage > 100) {
    return null;
  }

  return Math.round(percentage * 100);
}

export const PercentageDiscountField = ({
  field,
  path,
  readOnly,
}: NumberFieldClientProps) => {
  const { value, setValue } = useField<number | string | null>({ path });
  const [input, setInput] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setInput(
        typeof value === "number" ? displayPercentage(value) : (value ?? ""),
      );
    });
  }, [value]);

  const change = (next: string) => {
    setInput(next);
    if (!next.trim()) {
      setValue(null);

      return;
    }

    const basisPoints = toBasisPoints(next);
    setValue(basisPoints ?? next);
  };

  return (
    <div className="field-type percentage-discount-field">
      <FieldLabel
        htmlFor={`field-${path}`}
        label={field.label}
        required={field.required}
      />
      <input
        id={`field-${path}`}
        inputMode="decimal"
        max="100"
        min="0.01"
        onChange={(event) => change(event.target.value)}
        placeholder="مثلاً ۱۵"
        readOnly={readOnly}
        step="0.01"
        type="text"
        value={input}
      />
      {typeof field.admin?.description === "string" && (
        <FieldDescription description={field.admin.description} path={path} />
      )}
    </div>
  );
};
