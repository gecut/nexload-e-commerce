"use client";

import type { ReactNode } from "react";

import { match } from "ts-pattern";

import type { PanelRefusal, PanelState } from "./staff-panel.hook";

import { useKeptFocus } from "./_kept-focus.hook";
import { PanelButton } from "./panel-button.comp";

type PanelFrameProps<View> = {
  children: (view: View) => ReactNode;
  /** The class of the page; the stylesheet finds the panel by it. */
  className: string;
  /** Stands beside the failed read: the card that would show it is not there. */
  refusal: PanelRefusal | null;
  retry: () => void;
  state: PanelState<View>;
};

/** What stands at the top of an order page while its view loads, when that failed, and when it is there. */
export function PanelFrame<View>({ children, className, refusal, retry, state }: PanelFrameProps<View>) {
  const { onFocus, root } = useKeptFocus(state);

  return (
    <div className={`${className} field-type staff-panel`} onFocus={onFocus} ref={root}>
      {match(state)
        .with({ kind: "loading" }, () => <p className="panel-card staff-panel__loading" role="status">کمی صبر کنید…</p>)
        .with({ kind: "failed" }, () => (
          <div className="panel-card" tabIndex={-1}>
            {refusal && <p className="panel-error" role="alert">{refusal.text}</p>}
            <p className="panel-error" role="alert">اطلاعات سفارش خوانده نشد.</p>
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
