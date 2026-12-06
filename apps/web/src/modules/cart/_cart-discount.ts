import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { match } from "ts-pattern";

import type { StatusMessageState } from "@/shared/ui/status-message";

import type { CartData } from "./_cart-state";

export type CartQuote = InferContractRouterOutputs<ApiContract>["cart"]["quote"];

/** The outcome of the last discount request, valid only for the cart it was made for. */
export type CartDiscount = {
  /** The code the server applied and the subtotal it quoted, apart from the input text. */
  applied: { code: string; discountedSubtotal: number } | null;
  /** `cartQuoteKey` of the cart at request time. */
  cartKey: string;
  feedback: StatusMessageState | null;
};

/** Identifies the cart a quote was made for: its subtotal and each line's quantity. */
export function cartQuoteKey(cart: CartData): string {
  const lines = cart.items.map((item) => `${String(item.variant.id)}x${String(item.quantity)}`);

  return `${String(cart.subtotal)}|${lines.join(",")}`;
}

export function discountFromQuote(code: string, quote: CartQuote, cartKey: string): CartDiscount {
  return match(quote.discountResult)
    .with({ status: "applied" }, () => ({
      applied: { code, discountedSubtotal: quote.discountedSubtotal },
      cartKey,
      feedback: { text: "کد تخفیف با موفقیت اعمال شد.", tone: "success" as const },
    }))
    .with({ status: "rejected" }, () => ({
      applied: null,
      cartKey,
      feedback: { text: "این کد تخفیف برای سبد فعلی قابل استفاده نیست.", tone: "danger" as const },
    }))
    .with({ status: "not-applied" }, () => ({ applied: null, cartKey, feedback: null }))
    .exhaustive();
}

/** A failed request drops any earlier quote, so the summary never shows money from it. */
export function discountFromError(message: string, cartKey: string): CartDiscount {
  return { applied: null, cartKey, feedback: { text: message, tone: "danger" } };
}

/** The discount to show for the cart now; a quote made for another subtotal or other quantities is dropped. */
export function currentDiscount(discount: CartDiscount | null, cartKey: string): CartDiscount | null {
  return discount?.cartKey === cartKey ? discount : null;
}
