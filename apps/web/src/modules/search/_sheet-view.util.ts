import { match, P } from "ts-pattern";

import type { SuggestionState } from "./_suggestions.util";

/** What the sheet's body shows: recent searches and categories, or the outcome of a query. */
export type SheetView = "idle" | "results";

/**
 * The sheet's view for a suggestion state. Unlike the desktop panel, a slow load after a not-found
 * or an error stays in the results view, so the 120ms fade does not replay on every slow keystroke.
 * Only a load that starts from an empty field is idle.
 */
export function sheetViewOf(state: SuggestionState): SheetView {
  return match<SuggestionState, SheetView>(state)
    .with({ status: "idle" }, () => "idle")
    .with({ status: "loading" }, ({ previousQuery }) =>
      previousQuery === null ? "idle" : "results",
    )
    .with({ status: P.union("ready", "empty", "error") }, () => "results")
    .exhaustive();
}
