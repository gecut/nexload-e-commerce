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

/** Text the person typed, with the committed value it expects. */
export type QuantityDraft = {
  text: string;
  /**
   * The value the draft expects: the value it committed, or the value at the
   * time of typing when it committed nothing (a cleared field).
   */
  typedAt: number;
};

/**
 * The draft one keystroke leaves. It records the value the keystroke committed,
 * not the value before typing, so a later return to the pre-typing value (a
 * server cap, a failed request that rolls back) drops the stale text.
 */
export function draftForTyped(
  typed: TypedQuantity,
  value: number,
): QuantityDraft | null {
  if (typed.draft === null) return null;

  return { text: typed.draft, typedAt: typed.commit ?? value };
}

/**
 * The text the field shows for a draft: the draft itself while the committed
 * value is the one it expects, or one the draft reads as; `null`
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

/** The stepper field state: the draft and the committed value it last saw. */
export type QuantityField = {
  draft: QuantityDraft | null;
  value: number;
};

/**
 * Reconciles the field with a new committed value. Any change of the value
 * re-checks the draft and re-anchors a kept draft on the new value, so a value
 * that leaves and returns (5, 6, 5) cannot bring back stale text.
 */
export function reconcileDraft(
  field: QuantityField,
  value: number,
): QuantityField {
  if (field.value === value) return field;

  const text = visibleDraft(field.draft, value);

  return { draft: text === null ? null : { text, typedAt: value }, value };
}
