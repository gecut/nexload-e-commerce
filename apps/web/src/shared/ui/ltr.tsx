import type { ReactNode } from "react";

export type LtrProps = {
  children: ReactNode;
};

/**
 * Displays an LTR value (a phone, a code) as an isolated run inside RTL text. Inputs keep their own `dir`.
 * It shows the value as given, so canonical Latin digits stay Latin on purpose.
 */
export function Ltr({ children }: LtrProps) {
  return (
    <span className="ltr-isolate" dir="ltr">
      {children}
    </span>
  );
}
