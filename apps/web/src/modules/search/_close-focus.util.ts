import { match } from "ts-pattern";

/** What opened the sheet: a tap or click on the header field, or the keyboard (typing, ArrowDown). */
export type SheetOpenedBy = "keyboard" | "pointer";

/**
 * What closed it: a tap on the back arrow (`pointer`); Esc, or the back arrow pressed from a
 * keyboard or a screen reader (`keyboard`); or anything else, such as the phone's Back button (`history`).
 */
export type SheetClosedBy = "history" | "keyboard" | "pointer";

/**
 * Whether closing the sheet sends focus back to the header field. A keyboard or screen-reader user
 * needs it back where they started. After a tap it must not: on a phone, a focused field opens the
 * keyboard again, with nothing on screen to type into.
 */
export function restoresFocusOnClose(
  openedBy: SheetOpenedBy,
  closedBy: SheetClosedBy,
): boolean {
  return match(closedBy)
    .with("keyboard", () => true)
    .with("pointer", () => false)
    .with("history", () => openedBy === "keyboard")
    .exhaustive();
}
