import { operationErrorText } from "@/shared/lib/operation-error-text.util";
import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import type { PanelRefusal, PanelState, RunPanelCall } from "./staff-panel.hook";

const UNKNOWN_OUTCOME = "معلوم نیست این کار ثبت شد یا نه. وضعیت و مبلغ‌های همین صفحه را نگاه کنید و اگر ثبت نشده بود، دوباره انجام دهید.";

type PanelEffects = {
  /** Reads the form and the counts of the menu again. */
  refresh: () => void;
  /** Reads the view of the panel again and says whether that worked; `mayKeepOldView` counts when it did not. */
  reload: (mayKeepOldView: boolean) => Promise<boolean>;
  toast: (text: string) => void;
};

/** A refusal that was declared, or an input that was never sent. Every other failure may hide a saved deed. */
function isCertainRefusal(error: unknown): boolean {
  return isCMSOperationError(error) && (error.defined || error.code === "INPUT_VALIDATION_FAILED");
}

/**
 * The state after a reload. When the read failed, an old view may stay only if the deed surely changed nothing:
 * then typed text survives. Otherwise its buttons and amounts could repeat a deed that is already saved.
 */
export function stateAfterReload<View>(
  current: PanelState<View>,
  next: PanelState<View>,
  mayKeepOldView: boolean,
): PanelState<View> {
  return next.kind === "failed" && current.kind === "ready" && mayKeepOldView ? current : next;
}

/**
 * Reads the panel and then the form of the page, after a deed that may be saved: its form would keep the old amounts.
 * A panel that cannot be read leaves the form alone; the person tries again, and that comes here, too.
 */
export async function readPanelAgain({ refresh, reload }: Pick<PanelEffects, "refresh" | "reload">): Promise<void> {
  if (await reload(false)) refresh();
}

/**
 * Runs one deed of a panel and brings the page up to date. A call without `done` changes nothing on the server, so
 * nothing is read again. A failure comes back as a sentence, and the panel is read again: the state on the screen may
 * be the reason, or the deed is saved and only its answer is lost.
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
    const isDeed = done !== undefined;

    if (!isDeed || isCertainRefusal(error)) await effects.reload(true);
    else await readPanelAgain(effects);

    return { place, text: operationErrorText(error, conflict, isDeed ? UNKNOWN_OUTCOME : undefined) };
  }

  if (done !== undefined) {
    effects.toast(done);
    await effects.reload(false);
    effects.refresh();
  }

  return null;
}
