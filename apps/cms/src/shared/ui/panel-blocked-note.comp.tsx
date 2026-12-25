import { usePanelBlocked } from "./panel-blocked.provider";

/** Repeats quietly why the buttons of a lower card wait: on a phone the first card is some screens above it. */
export function PanelBlockedNote() {
  const blocked = usePanelBlocked();

  return blocked && <p className="panel-note">{blocked.text}</p>;
}
