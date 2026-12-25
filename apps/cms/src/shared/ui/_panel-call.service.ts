import { operationErrorText } from "@/shared/lib/operation-error-text.util";
import { UnsentError } from "@/shared/lib/unsent.errors";
import { isCMSOperationError } from "@nexload-sdk/payload-operations/errors";

import type { PanelRefusal, PanelState, RunPanelCall } from "./staff-panel.hook";

const UNKNOWN_OUTCOME = "معلوم نیست این کار ثبت شد یا نه. همین صفحه را نگاه کنید و اگر ثبت نشده بود، دوباره انجام دهید.";

type PanelEffects = {
  /** Reads the form and the counts of the menu again. */
  refresh: () => Promise<void> | void;
  /** Reads the view of the panel again and says whether that worked; `mayKeepOldView` counts when it did not. */
  reload: (mayKeepOldView: boolean) => Promise<boolean>;
  toast: (text: string) => void;
};

/** A refusal that was declared, or an input that was never sent. Every other failure may hide a saved deed. */
function isCertainRefusal(error: unknown): boolean {
  return error instanceof UnsentError || isCMSOperationError(error) && (error.defined || error.code === "INPUT_VALIDATION_FAILED");
}

/** The sentence for a failure. A deed without a certain answer may be saved, and says so. */
function refusalText(error: unknown, conflict: string | undefined, isDeed: boolean): string {
  return error instanceof UnsentError ? error.message : operationErrorText(error, conflict, isDeed ? UNKNOWN_OUTCOME : undefined);
}

/** Refused because the order is not what the screen said. */
function isConflict(error: unknown): boolean {
  return isCMSOperationError(error) && error.code === "CONFLICT";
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
 * Reads the panel and then the form of the page, which would keep the old values below the new card: after a deed that
 * may be saved, and after a conflict, when the order has moved on. A panel that cannot be read leaves the form alone;
 * the person tries again, and that comes here, too.
 */
export async function readPanelAgain(
  { refresh, reload }: Pick<PanelEffects, "refresh" | "reload">,
  mayKeepOldView = false,
): Promise<void> {
  if (await reload(mayKeepOldView)) await refresh();
}

/**
 * Runs one deed of a panel and brings the page up to date. A call without `done` changes nothing on the server, so
 * nothing is read again. A failure comes back as a sentence, and the panel is read again: the state on the screen may
 * be the reason, or the deed is saved and only its answer is lost. A deed with `onLost` has no form any more then, and
 * its sentence stands at the place `main`.
 */
export async function runPanelCall(
  call: () => Promise<unknown>,
  options: Parameters<RunPanelCall>[1],
  effects: PanelEffects,
): Promise<PanelRefusal | null> {
  const { conflict, done, onLost, onUnsent, place } = options;

  try {
    await call();
  } catch (error) {
    // The CMS operation logs its own failure; the browser has no log transport, so the panel only shows the sentence.
    const isDeed = done !== undefined;
    const isUnchanged = !isDeed || isCertainRefusal(error);

    if (!isUnchanged || isConflict(error)) await readPanelAgain(effects, isUnchanged);
    else await effects.reload(isUnchanged);

    const text = refusalText(error, conflict, isDeed);

    if (error instanceof UnsentError) onUnsent?.();
    if (isUnchanged || !onLost) return { place, text };
    onLost();

    return { place: "main", text };
  }

  if (done !== undefined) {
    effects.toast(done);
    await effects.reload(false);
    await effects.refresh();
  }

  return null;
}
