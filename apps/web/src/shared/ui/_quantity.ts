import { parseNumber } from "@nexload-sdk/persian/digits";

/** Clamps a quantity to `[min, max]`; a `null` maximum leaves the top open. */
export function clampQuantity(
  value: number,
  min: number,
  max: number | null,
): number {
  return Math.min(Math.max(value, min), max ?? Number.POSITIVE_INFINITY);
}

/**
 * Reads typed quantity text in Latin, Persian or Arabic-Indic digits.
 * Returns `null` unless the text is a non-negative whole number; `parseNumber`
 * alone accepts fractions and negative values.
 */
export function parseQuantityInput(text: string): number | null {
  const parsed = parseNumber(text);

  if (parsed === null || !Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

/** What typing `text` into the stepper field does: the text to keep showing and the value to commit. */
export type TypedQuantity = {
  /** Text the field keeps showing; `null` shows the committed value. */
  draft: string | null;
  /** Value to send to `onChange`; `null` sends nothing. */
  commit: number | null;
};

/**
 * Reads one keystroke's field text. A clamped value drops the draft, so the
 * field shows the real bound (۸, not the typed ۹) instead of stale text.
 */
export function readTypedQuantity(
  text: string,
  min: number,
  max: number | null,
): TypedQuantity {
  const parsed = parseQuantityInput(text);

  if (parsed === null) return { commit: null, draft: text };

  const clamped = clampQuantity(parsed, min, max);

  return { commit: clamped, draft: clamped === parsed ? text : null };
}

/**
 * Keeps the draft across a change of the committed value only when the draft
 * still reads as that value; any other answer (a server cap, a button press)
 * replaces the typed text with the committed value.
 */
export function draftAfterValueChange(
  draft: string | null,
  value: number,
): string | null {
  if (draft === null) return null;

  return parseQuantityInput(draft) === value ? draft : null;
}
