"use client";

import { useCallback, useEffect, useRef } from "react";

const isLost = (element: Element | null) => element === null || element === document.body || element.matches(":disabled");

/**
 * Gives the focus back after a request. The fields of a form are locked while it is on its way, and its answer may take
 * the pressed button away or disable it; each of these drops the focus, and the next Tab starts at the top of the page.
 * Give the returned ref to the block of the form. The focus goes to where it was, and when that place is gone to the
 * block itself if it has `tabIndex={-1}`, or else to its first field or button. A visitor who left the block or its
 * field, or who pressed with a finger, keeps what they have.
 */
export function useReturnedFocus<Place extends HTMLElement>(isPending: boolean) {
  const place = useRef<Place>(null);
  const last = useRef<{ element: HTMLElement; isShown: boolean } | null>(null);
  const wasPending = useRef(false);

  // A form may come and go with its step, so the listener follows the block.
  const placeRef = useCallback((block: Place) => {
    // A field shows its focus always, a button only to the keyboard. A finger needs no focus back, which could open the keyboard of a phone.
    const remember = (element: Element | null) => {
      if (element instanceof HTMLElement) last.current = { element, isShown: element.matches(":focus-visible") };
    };
    const remembered = (event: FocusEvent) => remember(event.target as Element);
    // A field that is locked or taken away loses the focus too, so what became of it is looked at a moment later.
    const forgetLeft = ({ target }: FocusEvent) => queueMicrotask(() => {
      const element = target as Element;

      if (last.current?.element === element && element.isConnected && element !== document.activeElement && !isLost(element)) last.current = null;
    });

    place.current = block;
    if (block.contains(document.activeElement)) remember(document.activeElement);
    block.addEventListener("focusin", remembered);
    block.addEventListener("focusout", forgetLeft);

    return () => {
      block.removeEventListener("focusin", remembered);
      block.removeEventListener("focusout", forgetLeft);
      place.current = null;
    };
  }, []);

  useEffect(() => {
    if (isPending) {
      wasPending.current = true;

      return;
    }
    if (!wasPending.current) return;
    wasPending.current = false;
    if (!last.current?.isShown || !isLost(document.activeElement)) return;
    const { element } = last.current;
    const block = place.current;
    const next = element.isConnected && !isLost(element)
      ? element
      : block?.hasAttribute("tabindex") ? block : block?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)");

    next?.focus({ preventScroll: true });
  }, [isPending]);

  return placeRef;
}
