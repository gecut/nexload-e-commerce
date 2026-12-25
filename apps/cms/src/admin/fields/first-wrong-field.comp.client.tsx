"use client";

import { useForm, useFormProcessing, useFormSubmitted } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

const isDrawn = (element: Element) => element.getClientRects().length > 0;

/** The first of the selectors that finds something visible decides, not the order in the page. */
const firstDrawn = (root: Element | null | undefined, selectors: string[]) => (
  selectors.flatMap((selector) => [...root?.querySelectorAll<HTMLElement>(selector) ?? []].filter(isDrawn))[0]
);

/** A field may have a button before its box, for example the lock of an address, so the box comes first. */
const controls = [
  ":is(input, textarea, select):not(:disabled), [contenteditable='true']",
  "button:not(:disabled)",
];

/** A list and an open section count the errors in them, too, so the mark of what is closed comes before theirs. */
const marks = [
  ".field-error",
  ":is(.collapsible--collapsed > .collapsible__toggle-wrap, .tabs-field__tab-button:not(.tabs-field__tab-button--active)) .error-pill",
  ".error-pill",
];

/** What a person has to use next: the box of the wrong field, or the button that opens the closed tab, section or row. */
const controlFor = (mark: Element) => (
  mark.closest<HTMLElement>("button") ?? firstDrawn(mark.closest(".collapsible__toggle-wrap, .field-type"), controls)
);

/**
 * After a refused save the page goes to the first wrong field and the field gets the focus: on a phone it is often off
 * the screen, and a person sees only that nothing was saved. When every wrong field stands in a closed tab, section or
 * row, the page goes to its mark.
 */
export function FirstWrongField() {
  const { formRef } = useForm();
  const isProcessing = useFormProcessing();
  const isRefused = useFormSubmitted();
  // An autosave can be refused too, while the person types. It never locks the form, so it is never "processing".
  const wasProcessing = useRef(false);

  useEffect(() => {
    const isSaveOver = wasProcessing.current && !isProcessing;

    wasProcessing.current = isProcessing;
    if (!isSaveOver || !isRefused) return;

    // The messages are drawn after the form has said that the save is over, and the mark of a closed tab later still:
    // Payload counts the wrong fields of a tab at most four times a second.
    let looks = 0;
    const interval = setInterval(() => {
      const mark = firstDrawn(formRef.current, marks);

      looks += 1;
      if (mark || looks === 5) clearInterval(interval);
      if (!mark) return;
      mark.scrollIntoView({ block: "center" });
      controlFor(mark)?.focus({ preventScroll: true });
    }, 100);

    return () => {
      clearInterval(interval);
    };
  }, [formRef, isProcessing, isRefused]);

  return null;
}
