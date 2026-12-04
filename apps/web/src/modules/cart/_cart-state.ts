import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { match } from "ts-pattern";

export type CartData = InferContractRouterOutputs<ApiContract>["cart"]["get"];
export type CartItemData = CartData["items"][number];
export type CartItemId = CartItemData["id"];
export type VariantId = CartItemData["variant"]["id"];

export type CartStatus = "error" | "idle" | "ready";

type PendingLine = { quantity: number; sequence: number };

export type CartState = {
  cart: CartData | null;
  error: string | null;
  pending: Record<string, PendingLine>;
  status: CartStatus;
};

export type CartAction =
  | { cart: CartData; type: "hydrated" }
  | { message: string; type: "load-failed" }
  | { quantity: number; sequence: number; type: "quantity-requested"; variantId: VariantId }
  | { cart: CartData; sequence: number; type: "server-confirmed"; variantId: VariantId }
  | { message: string; sequence: number; type: "request-failed"; variantId: VariantId }
  | { cart: CartData; type: "replaced" };

export const initialCartState: CartState = { cart: null, error: null, pending: {}, status: "idle" };

function withoutPending(pending: CartState["pending"], variantId: VariantId): CartState["pending"] {
  const { [String(variantId)]: _removed, ...rest } = pending;

  return rest;
}

/** Removes the pending entry of a variant only when it still belongs to the request `sequence`. */
function settledPending(state: CartState, variantId: VariantId, sequence: number): CartState["pending"] | null {
  return state.pending[String(variantId)]?.sequence === sequence ? withoutPending(state.pending, variantId) : null;
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  return match(action)
    // The server seed is a snapshot from render time: once a client load or mutation made the cart ready, it is older.
    .with({ type: "hydrated" }, ({ cart }) =>
      state.status === "ready" ? state : { ...state, cart, error: null, status: "ready" as const },
    )
    .with({ type: "replaced" }, ({ cart }) => ({ ...state, cart, error: null, status: "ready" as const }))
    // A failed refresh keeps a cart that is already known; only a cart that was never loaded is an error state.
    .with({ type: "load-failed" }, ({ message }) => ({
      ...state,
      error: message,
      status: state.cart === null ? ("error" as const) : state.status,
    }))
    .with({ type: "quantity-requested" }, ({ quantity, sequence, variantId }) => ({
      ...state,
      error: null,
      pending: { ...state.pending, [String(variantId)]: { quantity: Math.max(0, quantity), sequence } },
    }))
    .with({ type: "server-confirmed" }, ({ cart, sequence, variantId }) => ({
      ...state,
      cart,
      pending: settledPending(state, variantId, sequence) ?? state.pending,
    }))
    .with({ type: "request-failed" }, ({ message, sequence, variantId }) => {
      const pending = settledPending(state, variantId, sequence);

      return pending === null ? state : { ...state, error: message, pending };
    })
    .exhaustive();
}

/** The quantity the shopper sees: the pending value, else the server value, else 0. */
export function quantityOf(state: CartState, variantId: VariantId): number {
  const pending = state.pending[String(variantId)];

  if (pending) return pending.quantity;

  return state.cart?.items.find((item) => item.variant.id === variantId)?.quantity ?? 0;
}

/** Sum of `quantityOf` over every variant in the server cart or in a pending request. */
export function itemCount(state: CartState): number {
  const variantIds = new Set<string>([
    ...(state.cart?.items ?? []).map((item) => String(item.variant.id)),
    ...Object.keys(state.pending),
  ]);
  let count = 0;

  for (const key of variantIds) {
    const pending = state.pending[key];
    count += pending ? pending.quantity : (state.cart?.items.find((item) => String(item.variant.id) === key)?.quantity ?? 0);
  }

  return count;
}

/** The server cart with pending quantities overlaid on its existing lines; a new variant's line appears once confirmed. */
export function visibleCart(state: CartState): CartData | null {
  if (state.cart === null) return null;
  if (Object.keys(state.pending).length === 0) return state.cart;

  const items = state.cart.items.flatMap((item) => {
    const quantity = quantityOf(state, item.variant.id);

    if (quantity === item.quantity) return [item];

    return quantity > 0 ? [{ ...item, lineTotal: item.unitPrice * quantity, quantity }] : [];
  });

  return { ...state.cart, items, subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0) };
}
