"use client";

import { flushSync } from "react-dom";

import { focusFirstInvalidField } from "./focus-first-invalid-field.util";

/**
 * Runs the submit command of a feature. When its check refuses a field, the errors are on the page first and the focus
 * goes to the first of them, so a screen reader reads the field with its error. Call it in the submit event itself.
 */
export function submitWithFocus(form: HTMLElement | null, submit: () => unknown): void {
  flushSync(() => void submit());
  focusFirstInvalidField(form);
}
