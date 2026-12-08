type TextField = HTMLInputElement | HTMLTextAreaElement;

const isTextField = (element: HTMLElement): element is TextField =>
  "value" in element && "setSelectionRange" in element;

/**
 * Moves the caret from one field to another inside the same tap: the target takes the typed text
 * and the selection, then focus. Call it synchronously from the `focus`, `click` or `input` handler
 * that the tap fired, with no timer before it: iOS Safari opens (or keeps) the keyboard only for a
 * `focus()` made inside the gesture, and moving focus between two fields keeps it open.
 */
export function handOffFocus(from: HTMLElement, to: HTMLElement): void {
  if (!isTextField(from) || !isTextField(to)) {
    to.focus({ preventScroll: true });

    return;
  }

  const { selectionDirection, selectionEnd, selectionStart, value } = from;

  to.value = value;
  // `preventScroll`: the target sits in a fixed layer, so iOS has nothing to scroll into view.
  to.focus({ preventScroll: true });

  if (selectionStart !== null && selectionEnd !== null) {
    to.setSelectionRange(
      selectionStart,
      selectionEnd,
      selectionDirection ?? "none",
    );
  }
}
