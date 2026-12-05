import { clampQuantity } from "@/shared/lib/clamp-quantity";
import { parseQuantityInput } from "@/shared/lib/parse-quantity-input";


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

/** Text the person typed, with the committed value it was typed against. */
export type QuantityDraft = {
  text: string;
  typedAt: number;
};

/**
 * The text the field shows for a draft: the draft itself while the committed
 * value is the one it was typed against, or one the draft reads as; `null`
 * (show the committed value) once the value changed from outside.
 */
export function visibleDraft(
  draft: QuantityDraft | null,
  value: number,
): string | null {
  if (draft === null) return null;
  if (draft.typedAt === value) return draft.text;

  return draftAfterValueChange(draft.text, value);
}
