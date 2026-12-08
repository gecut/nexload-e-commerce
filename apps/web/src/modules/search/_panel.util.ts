import { match } from "ts-pattern";

/**
 * The desktop search panel. `instant`: it opens and closes with no motion, because the keyboard
 * opened it. `pointerDown`: a pointer is pressing the field right now, so the focus it causes is a
 * pointer focus.
 */
export type PanelState = { instant: boolean; open: boolean; pointerDown: boolean };

export type PanelEvent =
  /** Esc or a submitted search: closes with no motion. */
  | { type: "dismiss" }
  /** The field gained focus: a pointer press opens with motion, anything else (Tab) without. */
  | { type: "focus" }
  /** Typing or ↑/↓ in the field. */
  | { type: "keyboard" }
  /** Focus left the form, or a link in the panel was followed: closes the way it opened. */
  | { type: "leave" }
  /** A click on the field that already has focus (for example after Esc). */
  | { type: "pointer-click" }
  /** A pointer press on the field. */
  | { type: "pointer-down" }
  /** A pointer release anywhere: the press is over, so a later focus is not a pointer focus. */
  | { type: "pointer-up" }
  /** `/`, ⌘K or Ctrl+K. */
  | { type: "shortcut" };

export const closedPanel: PanelState = { instant: false, open: false, pointerDown: false };

function opened(panel: PanelState, instant: boolean): PanelState {
  return panel.open ? panel : { ...panel, instant, open: true };
}

/** The next panel state; an event that changes nothing returns the same object. */
export function nextPanel(panel: PanelState, event: PanelEvent): PanelState {
  return match(event)
    .with({ type: "pointer-down" }, () => (panel.pointerDown ? panel : { ...panel, pointerDown: true }))
    .with({ type: "pointer-up" }, () => (panel.pointerDown ? { ...panel, pointerDown: false } : panel))
    .with({ type: "focus" }, () => opened(panel, !panel.pointerDown))
    .with({ type: "pointer-click" }, () => opened(panel, false))
    .with({ type: "keyboard" }, { type: "shortcut" }, () => opened(panel, true))
    .with({ type: "dismiss" }, () => ({ ...panel, instant: true, open: false }))
    .with({ type: "leave" }, () => (panel.open ? { ...panel, open: false } : panel))
    .exhaustive();
}

/**
 * Esc while the panel is open: send focus back to the field, then close the panel. The order
 * matters: when focus was on a chip, a tile or the clear button, `focusField` fires the field's own
 * `focus` event, which would reopen a panel that is already closed. Sent first, it changes nothing.
 */
export function dismissToField(focusField: () => void, send: (event: PanelEvent) => void): void {
  focusField();
  send({ type: "dismiss" });
}
