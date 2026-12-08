"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

import {
  idleSheetTrigger,
  nextSheetTrigger,
  type SheetTriggerEvent,
  type SheetTriggerOpen,
} from "./_sheet-trigger.util";

export type SheetTriggerOptions = {
  /** Runs synchronously inside the event, so the caller can move focus within the tap gesture. */
  onTrigger: (trigger: HTMLElement, open: SheetTriggerOpen) => void;
  /** True while the sheet itself focuses the trigger (focus going back after a close): not a request. */
  restoringRef: RefObject<boolean>;
};

const SELECTOR = "[data-search-trigger]";
// After a tap opens the sheet, the click of that same tap can land on what now lies under the finger.
const GHOST_CLICK_MS = 600;

// The header's search button: a click (tap, Enter or Space) always opens the sheet.
function buttonTriggerOf(target: EventTarget | null): HTMLButtonElement | null {
  return target instanceof Element
    ? target.closest<HTMLButtonElement>(`button${SELECTOR}`)
    : null;
}

function triggerOf(target: EventTarget | null): HTMLInputElement | null {
  return target instanceof HTMLInputElement && target.matches(SELECTOR)
    ? target
    : null;
}

/**
 * Swallows the click that finishes the tap which opened the sheet, when it lands inside the sheet.
 * iOS dispatches the mouse events of a tap after focus has moved, at the finger's position: by then
 * the sheet covers it, and the click would press the back button, a pill or a tile.
 */
export function swallowGhostClick(sheet: HTMLElement): void {
  const stop = () => {
    window.removeEventListener("click", swallow, true);
    clearTimeout(timer);
  };
  const swallow = (event: MouseEvent) => {
    if (event.target instanceof Node && sheet.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }

    stop();
  };
  const timer = setTimeout(stop, GHOST_CLICK_MS);

  // On `window`, in the capture phase: ahead of React's own listeners on the document.
  window.addEventListener("click", swallow, true);
}

/**
 * Listens on the document for the header's search button and fields (`[data-search-trigger]`), so
 * the header stays server-rendered. A click on the button opens the sheet. For a field: A tap focuses the field natively, which opens the iOS
 * keyboard; the `focus` handler then hands focus over in the same event. Focus without a pointer
 * press (Tab) leaves the field as a plain field: typing, ArrowDown or a click on it opens the sheet.
 * The decision is `nextSheetTrigger`.
 */
export function useSheetTrigger({
  onTrigger,
  restoringRef,
}: SheetTriggerOptions): void {
  const trigger = useEffectEvent(onTrigger);

  useEffect(() => {
    let state = idleSheetTrigger;
    const send = (field: HTMLInputElement | null, event: SheetTriggerEvent) => {
      const step = nextSheetTrigger(state, event);

      state = step.state;
      if (field !== null && step.open !== null) trigger(field, step.open);
    };
    // Events that only count on the header field while it has focus (not on a restore).
    const focused = (target: EventTarget | null) => {
      const field = triggerOf(target);

      return field !== null && document.activeElement === field ? field : null;
    };

    const onPointerDown = (event: PointerEvent) =>
      send(null, {
        onTrigger: triggerOf(event.target) !== null,
        primary: event.button === 0,
        type: "pointer-down",
      });
    const onPressEnd = () => send(null, { type: "press-end" });
    const onFocusIn = (event: FocusEvent) => {
      const field = triggerOf(event.target);

      if (field !== null && !restoringRef.current)
        send(field, { type: "focus" });
    };
    const onFocusOut = (event: FocusEvent) => {
      if (triggerOf(event.target) !== null) send(null, { type: "blur" });
    };
    const onClick = (event: MouseEvent) => {
      const button = buttonTriggerOf(event.target);

      // A click from a tap or a mouse has a detail (the click count); Enter, Space or a screen reader gives 0.
      // The click ends the tap, so no ghost click follows. Synchronous: iOS opens the keyboard only
      // for a focus() made inside the tap.
      if (button !== null) {
        trigger(button, {
          by: event.detail === 0 ? "keyboard" : "pointer",
          guardGhostClick: false,
        });

        return;
      }

      const field = focused(event.target);

      if (field !== null) send(field, { type: "click" });
    };
    const onInput = (event: Event) => {
      const field = focused(event.target);

      if (field !== null) send(field, { type: "input" });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const field = focused(event.target);

      if (field === null || event.key !== "ArrowDown" || event.isComposing) {
        send(null, { type: "key" });

        return;
      }

      event.preventDefault();
      send(field, { type: "arrow-down" });
    };

    // Capture on `window`: the press ends before any handler can stop the tap's click.
    window.addEventListener("click", onPressEnd, true);
    window.addEventListener("pointercancel", onPressEnd, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("click", onClick);
    document.addEventListener("input", onInput);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("click", onPressEnd, true);
      window.removeEventListener("pointercancel", onPressEnd, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("click", onClick);
      document.removeEventListener("input", onInput);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [restoringRef]);
}
