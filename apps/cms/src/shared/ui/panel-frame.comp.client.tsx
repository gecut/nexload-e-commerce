"use client";

import type { ReactNode } from "react";

import { match } from "ts-pattern";

import type { PanelState } from "./staff-panel.hook";

import { PanelButton } from "./panel-button.comp";

type PanelFrameProps<View> = {
  children: (view: View) => ReactNode;
  /** The class of the page; the stylesheet finds the panel by it. */
  className: string;
  retry: () => void;
  state: PanelState<View>;
};

/** What stands at the top of an order page while its view loads, when that failed, and when it is there. */
export function PanelFrame<View>({ children, className, retry, state }: PanelFrameProps<View>) {
  return (
    <div className={`${className} field-type staff-panel`}>
      {match(state)
        .with({ kind: "loading" }, () => <p className="panel-card staff-panel__loading" role="status">کمی صبر کنید…</p>)
        .with({ kind: "failed" }, () => (
          <div className="panel-card">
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
