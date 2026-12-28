"use client";

import { type ReactNode, useEffect } from "react";
import { match } from "ts-pattern";

import type { PanelRefusal, PanelState } from "./staff-panel.hook";

import { useKeptFocus } from "./_kept-focus.hook";
import { PanelButton } from "./panel-button.comp";

type PanelFrameProps<View> = {
  children: (view: View) => ReactNode;
  /** What stands there after a failed read. */
  failure?: string;
  /** Stands beside the failed read: the card that would show it is not there. */
  refusal: PanelRefusal | null;
  retry: () => void;
  state: PanelState<View>;
};

/** What stands at the top of an order page while its view loads, when that failed, and when it is there. */
export function PanelFrame<View>({
  children,
  failure = "اطلاعات سفارش خوانده نشد.",
  refusal,
  retry,
  state,
}: PanelFrameProps<View>) {
  const { onFocus, root } = useKeptFocus(state);

  // The sentence of a closed form stands in the first card, and on a phone nobody would see it from the last one.
  useEffect(() => {
    if (!refusal) return;
    const alerts = [...(root.current?.querySelectorAll('[role="alert"]') ?? [])];

    alerts.find(({ textContent }) => textContent.includes(refusal.text))?.scrollIntoView({ block: "nearest" });
  }, [refusal, root]);

  return (
    <div className="field-type staff-panel" onFocus={onFocus} ref={root}>
      {match(state)
        .with({ kind: "loading" }, () => <p className="panel-card staff-panel__loading" role="status">کمی صبر کنید…</p>)
        .with({ kind: "failed" }, () => (
          <div className="panel-card" tabIndex={-1}>
            {refusal && <p className="panel-error" role="alert">{refusal.text}</p>}
            <p className="panel-error" role="alert">{failure}</p>
            <div className="panel-actions">
              <PanelButton kind="quiet" onClick={retry}>تلاش دوباره</PanelButton>
            </div>
          </div>
        ))
        .with({ kind: "ready" }, ({ view }) => children(view))
        .exhaustive()}
    </div>
  );
}
