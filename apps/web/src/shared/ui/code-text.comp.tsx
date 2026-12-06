import type { ReactNode } from "react";

import { Ltr } from "./ltr.comp";

export type CodeTextProps = {
  children: ReactNode;
};

/**
 * Displays a SKU, an order number, a tracking code or a discount code: LTR with tabular digits.
 * Codes keep their canonical Latin digits on purpose, so a customer can type or quote them back.
 */
export function CodeText({ children }: CodeTextProps) {
  return (
    <Ltr>
      <span className="tabular-nums">{children}</span>
    </Ltr>
  );
}
