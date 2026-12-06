import { match } from "ts-pattern";

import type { CartStatus } from "./_state.service";

export type CartView = "empty" | "error" | "items" | "loading";

/**
 * What the cart surfaces render. A cart that never loaded is an error, not an
 * empty cart; the empty state needs a loaded cart with zero lines.
 */
export function cartView(status: CartStatus, lineCount: number): CartView {
  return match(status)
    .with("idle", () => "loading" as const)
    .with("error", () => "error" as const)
    .with("ready", () => (lineCount === 0 ? "empty" : "items") as CartView)
    .exhaustive();
}
