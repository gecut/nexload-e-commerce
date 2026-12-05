/**
 * The controls that announce a field error when they take focus: a text
 * field marked `aria-invalid`, and the trigger of an invalid select (React
 * Aria marks the select wrapper, not its trigger button).
 */
export const invalidFieldSelector = [
  'input[aria-invalid="true"]',
  'textarea[aria-invalid="true"]',
  '[data-invalid="true"] > [data-slot="select-trigger"]',
].join(", ");

type FocusRoot = {
  querySelector(selector: string): { focus(): void } | null;
};

/**
 * Moves focus to the first invalid field in `root`, in document order, so a
 * screen reader announces the field and its bound error text after a failed
 * submit. Returns whether a field took focus.
 */
export function focusFirstInvalidField(root: FocusRoot | null): boolean {
  const field = root?.querySelector(invalidFieldSelector) ?? null;

  if (!field) return false;
  field.focus();

  return true;
}
