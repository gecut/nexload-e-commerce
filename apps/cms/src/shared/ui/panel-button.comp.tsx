import type { ReactNode, Ref } from "react";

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
};

/** A button of an order panel. It never sends the form of the page around it. */
export function PanelButton({ children, disabled = false, kind, onClick, ref }: PanelButtonProps) {
  return (
    <button
      aria-disabled={disabled || undefined}
      className={`btn panel-button ${kindClasses[kind]}${disabled ? " btn--disabled" : ""}`}
      onClick={disabled ? undefined : onClick}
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
