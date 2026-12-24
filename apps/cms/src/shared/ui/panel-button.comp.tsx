import type { ReactNode } from "react";

const kindClasses = {
  danger: "btn--style-primary panel-button--danger",
  main: "btn--style-primary panel-button--main",
  quiet: "btn--style-secondary",
} as const;

type PanelButtonProps = {
  children: ReactNode;
  disabled?: boolean;
  /** `main`: the one next step. `danger`: an ending step that was asked about. `quiet`: everything else. */
  kind: keyof typeof kindClasses;
  onClick: () => void;
};

/** A button of an order panel. It never sends the form of the page around it. */
export function PanelButton({ children, disabled = false, kind, onClick }: PanelButtonProps) {
  return (
    <button className={`btn panel-button ${kindClasses[kind]}`} disabled={disabled} onClick={onClick} type="button">
      {children}
    </button>
  );
}
