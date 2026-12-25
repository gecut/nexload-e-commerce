import { toast, useDocumentInfo, useFormModified, useFormSubmitted, useRouteCache } from "@payloadcms/ui";
import { useEffect, useRef, useState } from "react";

import { useDrawerRefresh } from "./_drawer-refresh.hook";
import { readPanelAgain, runPanelCall } from "./_panel-call.service";
import { createPanelReads } from "./_panel-reads.service";
import { isFormUnsaved } from "./_unsaved-form.util";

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
  const isModified = useFormModified();
  const isSubmitted = useFormSubmitted();
  const isUnsaved = isFormUnsaved({ isModified, isSubmitted });
  const { data } = useDocumentInfo();
  const savedAt: unknown = data?.updatedAt;
  const [state, setState] = useState<PanelState<View>>({ kind: "loading" });
  const [reads] = useState(() => createPanelReads<View>(setState));
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<PanelRefusal | null>(null);
  // The state reaches the buttons one render later, and a second fast click must not send the deed twice.
  const isRunning = useRef(false);
  // A deed takes a while. What counts at its end is the form and the page of that moment, not of the click.
  const mayRefresh = useRef(false);
  const refreshDrawer = useDrawerRefresh(reads.expectRefresh);

  useEffect(() => {
    mayRefresh.current = !isUnsaved;
    // What changes next is this form, once it is saved.
    if (isUnsaved) reads.forgetRefresh();

    return () => {
      mayRefresh.current = false;
    };
  }, [isUnsaved, reads]);

  // A saved form may hold what the panel shows, such as the address of the receiver. The view on the screen stays until
  // the new one is there. When that cannot be read, the old one must go: somebody would copy the old address.
  useEffect(() => {
    void reads.readAfterChange(load);

    return reads.cancel;
  }, [load, reads, savedAt]);

  // The view on the screen stays until the read is over, so typed text survives.
  const reload = (mayKeepOldView: boolean) => reads.read(load, mayKeepOldView);

  const refresh = async () => {
    if (refreshDrawer) {
      try {
        await refreshDrawer();
      } catch {
        // The browser has no log transport. What became of the deed is said already; a panel with a view offers to try again.
        setState({ kind: "failed" });
      }

      return;
    }
    // It would drop what an admin typed meanwhile, or read a page that the person has gone on to.
    if (!mayRefresh.current) return;
    reads.expectRefresh();
    clearRouteCache();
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
    blocked: isUnsaved ? "اول تغییرهای فرم را ذخیره کنید." : null,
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
