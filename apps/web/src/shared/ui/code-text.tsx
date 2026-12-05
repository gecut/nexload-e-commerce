import type { ReactNode } from "react";

import { Ltr } from "./ltr";

export type CodeTextProps = {
  children: ReactNode;
};

/** Displays a SKU, an order number, a tracking code or a discount code: LTR with tabular digits. */
export function CodeText({ children }: CodeTextProps) {
  return (
    <Ltr>
      <span className="tabular-nums">{children}</span>
    </Ltr>
  );
}
