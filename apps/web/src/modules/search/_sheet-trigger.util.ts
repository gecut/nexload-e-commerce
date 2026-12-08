import { match, P } from "ts-pattern";

import type { SheetOpenedBy } from "./_close-focus.util";

/** `pressing`: a pointer pressed the header field and that tap has not finished yet. */
export type SheetTriggerState = { pressing: boolean };

export type SheetTriggerEvent =
  /** ArrowDown in the focused header field. */
  | { type: "arrow-down" }
  /** The header field lost focus. */
  | { type: "blur" }
  /** A click on the header field that already had focus (a re-tap after a close). */
  | { type: "click" }
  /** The header field gained focus (never sent for the sheet's own focus restore). */
  | { type: "focus" }
  /** Typing into the focused header field. */
  | { type: "input" }
  /** Any other key press. */
  | { type: "key" }
  /**
   * A pointer press anywhere; `onTrigger` when it landed on the header field, `primary` for the main
   * button (always for touch and pen). Only a primary press ends in the click that clears the flag.
   */
  | { onTrigger: boolean; primary: boolean; type: "pointer-down" }
  /** The tap is over: its click arrived anywhere, or the press was cancelled (a scroll). */
  | { type: "press-end" };

/**
 * The sheet opens. `by`: a tap or click, or the keyboard (closing decides from it where focus goes).
 * `guardGhostClick`: a tap opened it, so that tap's click may still land on it.
 */
export type SheetTriggerOpen = { by: SheetOpenedBy; guardGhostClick: boolean };

export const idleSheetTrigger: SheetTriggerState = { pressing: false };

const keep = (state: SheetTriggerState) => ({ open: null, state });

/**
 * Decides whether an event on the header search field opens the sheet. Focus opens it only when a
 * pointer pressed the field, so Tab passes through the header (WCAG 3.2.1): a keyboard user opens
 * the sheet by typing, ArrowDown or a click, and Enter still submits the header's GET form.
 *
 * The press ends on the tap's click, on `pointercancel`, on the field's blur or on any key press,
 * not on `pointerup`: on touch, `pointerup` fires before the focus the tap causes.
 */
export function nextSheetTrigger(
  state: SheetTriggerState,
  event: SheetTriggerEvent,
): { open: null | SheetTriggerOpen; state: SheetTriggerState } {
  return (
    match<
      SheetTriggerEvent,
      { open: null | SheetTriggerOpen; state: SheetTriggerState }
    >(event)
      .with({ type: "pointer-down" }, ({ onTrigger, primary }) =>
        keep({ pressing: onTrigger && primary }),
      )
      // A blur or a key press means no tap is in progress: no press can survive into a keyboard focus.
      .with({ type: P.union("blur", "key", "press-end") }, () =>
        keep(idleSheetTrigger),
      )
      .with({ type: "focus" }, () =>
        state.pressing
          ? {
              open: { by: "pointer", guardGhostClick: true },
              state: idleSheetTrigger,
            }
          : keep(state),
      )
      .with({ type: "click" }, () => ({
        open: { by: "pointer", guardGhostClick: false },
        state: idleSheetTrigger,
      }))
      .with({ type: P.union("arrow-down", "input") }, () => ({
        open: { by: "keyboard", guardGhostClick: false },
        state: idleSheetTrigger,
      }))
      .exhaustive()
  );
}
