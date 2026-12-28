import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { match } from "ts-pattern";

export type CartData = InferContractRouterOutputs<ApiContract>["cart"]["get"];
export type CartItemData = CartData["items"][number];
export type CartItemId = CartItemData["id"];
export type CartVariantId = CartItemData["variant"]["id"];

export type CartStatus = "error" | "idle" | "ready";

type PendingLine = {
  quantity: number;
  sequence: number;
  variantId: CartVariantId;
};

export type CartState = {
  cart: CartData | null;
  error: string | null;
  pending: Record<string, PendingLine>;
  status: CartStatus;
};

export type CartAction =
  | { cart: CartData; type: "hydrated" }
  | { message: string; type: "load-failed" }
  | {
      quantity: number;
      sequence: number;
      type: "quantity-requested";
      variantId: CartVariantId;
    }
  | {
      cart: CartData;
      sequence: number;
      type: "server-confirmed";
      variantId: CartVariantId;
    }
  | {
      message: string;
      sequence: number;
      type: "request-failed";
      variantId: CartVariantId;
    }
  | { cart: CartData; type: "replaced" }
  // The session ended: the member cart is no longer the visitor's.
  | { type: "reset" };

export const initialCartState: CartState = {
  cart: null,
  error: null,
  pending: {},
  status: "idle",
};

/** The one key of a variant in `CartState["pending"]`. */
function pendingKey(variantId: CartVariantId): string {
  return String(variantId);
}

function withoutPending(
  pending: CartState["pending"],
  variantId: CartVariantId,
): CartState["pending"] {
  const { [pendingKey(variantId)]: _removed, ...rest } = pending;

  return rest;
}

/** Removes the pending entry of a variant only when it still belongs to the request `sequence`. */
function settledPending(
  state: CartState,
  variantId: CartVariantId,
  sequence: number,
): CartState["pending"] | null {
  return state.pending[pendingKey(variantId)]?.sequence === sequence
    ? withoutPending(state.pending, variantId)
    : null;
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  return (
    match(action)
      // The server seed is a snapshot from render time: once a client load or mutation made the cart ready, it is older.
      .with({ type: "hydrated" }, ({ cart }) =>
        state.status === "ready"
          ? state
          : { ...state, cart, error: null, status: "ready" as const },
      )
      .with({ type: "replaced" }, ({ cart }) => ({
        ...state,
        cart,
        error: null,
        status: "ready" as const,
      }))
      .with({ type: "reset" }, () => initialCartState)
      // A failed refresh keeps a cart that is already known; only a cart that was never loaded is an error state.
      .with({ type: "load-failed" }, ({ message }) => ({
        ...state,
        error: message,
        status: state.cart === null ? ("error" as const) : state.status,
      }))
      .with(
        { type: "quantity-requested" },
        ({ quantity, sequence, variantId }) => ({
          ...state,
          error: null,
          pending: {
            ...state.pending,
            [pendingKey(variantId)]: {
              quantity: Math.max(0, quantity),
              sequence,
              variantId,
            },
          },
        }),
      )
      .with({ type: "server-confirmed" }, ({ cart, sequence, variantId }) => ({
        ...state,
        cart,
        pending: settledPending(state, variantId, sequence) ?? state.pending,
      }))
      .with({ type: "request-failed" }, ({ message, sequence, variantId }) => {
        const pending = settledPending(state, variantId, sequence);

        return pending === null ? state : { ...state, error: message, pending };
      })
      .exhaustive()
  );
}

/** The quantity the shopper sees: the pending value, else the server value, else 0. */
export function cartQuantityOf(
  state: CartState,
  variantId: CartVariantId,
): number {
  const pending = state.pending[pendingKey(variantId)];

  if (pending) return pending.quantity;

  return (
    state.cart?.items.find((item) => item.variant.id === variantId)?.quantity ??
    0
  );
}

/** Sum of `cartQuantityOf` over every variant in the server cart or in a pending request. */
export function cartItemCount(state: CartState): number {
  const variantIds = new Set<CartVariantId>([
    ...(state.cart?.items ?? []).map((item) => item.variant.id),
    ...cartPendingVariantIds(state),
  ]);
  let count = 0;

  for (const variantId of variantIds) count += cartQuantityOf(state, variantId);

  return count;
}

/** The variants with a quantity request that the server has not confirmed yet. */
export function cartPendingVariantIds(state: CartState): CartVariantId[] {
  return Object.values(state.pending).map((line) => line.variantId);
}

/** The server cart with pending quantities overlaid on its existing lines; a new variant's line appears once confirmed. */
export function visibleCart(state: CartState): CartData | null {
  if (state.cart === null) return null;
  if (Object.keys(state.pending).length === 0) return state.cart;

  const items = state.cart.items.flatMap((item) => {
    const quantity = cartQuantityOf(state, item.variant.id);

    if (quantity === item.quantity) return [item];

    return quantity > 0
      ? [
          {
            ...item,
            lineTotal: item.unitPrice * quantity,
            quantity,
            // Until the server answers with the price of the new quantity, line and saving use the same known prices.
            savingsAmount: (item.baseUnitPrice - item.unitPrice) * quantity,
          },
        ]
      : [];
  });

  return {
    ...state.cart,
    items,
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
  };
}
