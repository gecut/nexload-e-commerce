import { operationErrorText } from "@/shared/lib/operation-error-text.util";

import type { PanelRefusal, RunPanelCall } from "./staff-panel.hook";

type PanelEffects = {
  /** Reads the form and the counts of the menu again. */
  refresh: () => void;
  /** Reads the view of the panel again. */
  reload: () => Promise<void>;
  toast: (text: string) => void;
};

/**
 * Runs one deed of a panel and brings the page up to date. A call without `done` changes nothing on the server, so
 * nothing is read again. A refusal comes back as a sentence, and the panel is read again, because the state on the
 * screen may be the reason.
 */
export async function runPanelCall(
  call: () => Promise<unknown>,
  options: Parameters<RunPanelCall>[1],
  effects: PanelEffects,
): Promise<PanelRefusal | null> {
  const { conflict, done, place } = options;

  try {
    await call();
  } catch (error) {
    // The CMS operation logs its own failure; the browser has no log transport, so the panel only shows the sentence.
    await effects.reload();

    return { place, text: operationErrorText(error, conflict) };
  }

  if (done !== undefined) {
    effects.toast(done);
    await effects.reload();
    effects.refresh();
  }

  return null;
}
