import { toast, useDocumentInfo, useFormModified, useRouteCache } from "@payloadcms/ui";
import { useEffect, useRef, useState } from "react";

import { readPanelAgain, runPanelCall, stateAfterReload } from "./_panel-call.service";

export type PanelState<View> = { kind: "failed" } | { kind: "loading" } | { kind: "ready"; view: View };

/** Why a deed was refused, and beside which button the sentence stands. */
export type PanelRefusal = { place: string; text: string };

/**
 * Runs one deed. `done` is the short message after a change; a call without it changes nothing. `conflict` is the own
 * sentence of the deed for a conflict. `onLost` runs when nobody knows whether the deed is saved: a form whose second
 * send would do the deed twice forgets its text there. `onUnsent` runs when the deed stopped in the browser with an
 * `UnsentError`. The result says whether the call went through.
 */
export type RunPanelCall = (
  call: () => Promise<unknown>,
  options: { conflict?: string; done?: string; onLost?: () => void; onUnsent?: () => void; place: string },
) => Promise<boolean>;

async function readPanel<View>(load: () => Promise<View>): Promise<PanelState<View>> {
  try {
    return { kind: "ready", view: await load() };
  } catch {
    // No admin-side logger exists: `@repo/observability` logs on the server only and the CMS ships no
    // browser log transport. The CMS operation logs its own failure there; the panel only shows the state.
    return { kind: "failed" };
  }
}

/**
 * Loads the staff view of an order page and runs the deeds of its buttons, one at a time. `load` must be a stable
 * callback: a new one loads the view again. So does a save of the form below. `blocked` says why no button may work now, or is null. `dismiss` clears
 * the refusal; a block does that when it opens or closes. After `retry` a refusal has the place `main`, because the
 * block that it stood in went with the old view.
 */
export function useStaffPanel<View>(load: () => Promise<View>): {
  blocked: string | null;
  busy: boolean;
  dismiss: () => void;
  refusal: PanelRefusal | null;
  retry: () => void;
  run: RunPanelCall;
  state: PanelState<View>;
} {
  const { clearRouteCache } = useRouteCache();
  const isFormModified = useFormModified();
  const { data } = useDocumentInfo();
  const savedAt: unknown = data?.updatedAt;
  const [state, setState] = useState<PanelState<View>>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<PanelRefusal | null>(null);
  // The state reaches the buttons one render later, and a second fast click must not send the deed twice.
  const isRunning = useRef(false);
  // A deed takes a while. What counts at its end is the form and the page of that moment, not of the click.
  const mayRefresh = useRef(false);

  useEffect(() => {
    mayRefresh.current = !isFormModified;

    return () => {
      mayRefresh.current = false;
    };
  }, [isFormModified]);

  // A saved form may hold what the panel shows, such as the address of the receiver. The view on the screen stays until
  // the new one is there. When that cannot be read, the old one must go: somebody would copy the old address.
  useEffect(() => {
    let active = true;

    void readPanel(load).then((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
    };
  }, [load, savedAt]);

  // The view on the screen stays until the read is over, so typed text survives.
  const reload = async (mayKeepOldView: boolean) => {
    const next = await readPanel(load);

    setState((current) => stateAfterReload(current, next, mayKeepOldView));

    return next.kind === "ready";
  };

  const refresh = () => {
    // It would drop what an admin typed meanwhile, or read a page that the person has gone on to.
    if (mayRefresh.current) clearRouteCache();
  };

  const retry = () => {
    setState({ kind: "loading" });
    setRefusal((current) => current && { ...current, place: "main" });
    void readPanelAgain({ refresh, reload });
  };

  const run: RunPanelCall = async (call, options) => {
    if (isRunning.current) return false;
    isRunning.current = true;
    setBusy(true);
    setRefusal(null);
    try {
      const refused = await runPanelCall(call, options, {
        refresh,
        reload,
        toast: (text) => {
          toast.success(text);
        },
      });

      setRefusal(refused);

      return refused === null;
    } finally {
      isRunning.current = false;
      setBusy(false);
    }
  };

  return {
    // The refresh after a deed would drop what an admin typed into the form.
    blocked: isFormModified ? "اول تغییرهای فرم را ذخیره کنید." : null,
    busy,
    dismiss: () => {
      setRefusal(null);
    },
    refusal,
    retry,
    run,
    state,
  };
}
