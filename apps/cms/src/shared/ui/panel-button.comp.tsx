import type { ReactNode, Ref } from "react";

import { usePanelBlocked } from "./panel-blocked.provider";

const kindClasses = {
  danger: "btn--style-primary panel-button--danger",
  main: "btn--style-primary panel-button--main",
  quiet: "btn--style-secondary",
} as const;

type PanelButtonProps = {
  children: ReactNode;
  /** The button waits: it looks switched off and ignores a click, but the keyboard keeps its place on it. */
  disabled?: boolean;
  /** `main`: the one next step. `danger`: an ending step that was asked about. `quiet`: everything else. */
  kind: keyof typeof kindClasses;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
  /** It sends nothing, so it also works while the form of the page has unsaved changes. */
  sendsNothing?: boolean;
};

/**
 * A button of an order panel. It never sends the form of the page around it. While that form has unsaved changes it
 * waits, and points to the sentence that says so.
 */
export function PanelButton({ children, disabled = false, kind, onClick, ref, sendsNothing = false }: PanelButtonProps) {
  const reason = usePanelBlocked();
  const blocked = sendsNothing ? null : reason;
  const isWaiting = disabled || blocked !== null;

  return (
    <button
      aria-describedby={blocked?.id}
      aria-disabled={isWaiting || undefined}
      className={`btn panel-button ${kindClasses[kind]}${isWaiting ? " btn--disabled" : ""}`}
      onClick={isWaiting ? undefined : onClick}
      onKeyDown={(event) => {
        // The button keeps the focus and may already name the next step: a held key must not take that one, too.
        if (event.key === "Enter" && event.repeat) event.preventDefault();
      }}
      ref={ref}
      type="button"
    >
      {children}
    </button>
  );
}
