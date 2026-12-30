import type { ContractRouterClient, InferContractRouterInputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

import { ordersPageSize } from "@/shared/lib";

import type { CheckoutCart, CheckoutPreview, CheckoutPreviewFailure, CheckoutState } from "./_state.types";

type ApiClient = ContractRouterClient<ApiContract>;

/** The calls the first checkout state needs; the browser `api` and `serverApi()` both satisfy it. */
export type CheckoutClient = {
  cart: Pick<ApiClient["cart"], "get">
  checkout: Pick<ApiClient["checkout"], "preview">
  orders: Pick<ApiClient["orders"], "list">
};

/** The panel state for one preview: its addresses and the address and method the server selected. */
export function checkoutStateFrom(cart: CheckoutCart, preview: CheckoutPreview): CheckoutState {
  return {
    addressId: String(preview.selectedAddressId ?? ""),
    addresses: preview.addresses,
    cart,
    preview,
    previewFailure: null,
    shippingMethodId: String(preview.selectedShippingMethodId ?? ""),
    waitingOrderId: null,
  };
}

function withoutPreview(cart: CheckoutCart, previewFailure: CheckoutPreviewFailure | null): CheckoutState {
  return { addressId: "", addresses: [], cart, preview: null, previewFailure, shippingMethodId: "", waitingOrderId: null };
}

/**
 * The state of an empty cart. It may have become an order a moment ago: the visitor came back from the gateway, or the
 * answer of the shop was lost. The page then leads to that order. The API client logged a failure, and the cart is empty all the same.
 */
export async function emptyCheckoutState({ orders }: Pick<CheckoutClient, "orders">, cart: CheckoutCart): Promise<CheckoutState> {
  const recent = await orders.list({ page: 1, pageSize: ordersPageSize }).then(({ items }) => items, () => []);

  return { ...withoutPreview(cart, null), waitingOrderId: recent.find(({ status }) => status === "pending-payment")?.id ?? null };
}

/** The address, shipping method and code to price; empty for the server's own defaults. */
export type CheckoutSelection = InferContractRouterInputs<ApiContract>["checkout"]["preview"];

/** The cart and the preview of `selection`, read together: the lines and the total always come from the same prices. */
export async function readCheckoutState(client: CheckoutClient, selection: CheckoutSelection): Promise<CheckoutState> {
  const [cart, preview] = await Promise.all([client.cart.get({}), client.checkout.preview(selection)]);

  return checkoutStateFrom(cart, preview);
}

/**
 * The cart and one preview with the server's default address and first shipping method. A defined API error of the
 * preview becomes `previewFailure`, so the panel explains it; an undefined one (network, a bug) still rejects.
 */
export async function resolveCheckoutState(client: CheckoutClient): Promise<CheckoutState> {
  const cart = await client.cart.get({});

  // The preview rejects an empty cart, so the panel shows the empty state without one.
  if (cart.items.length === 0) return emptyCheckoutState(client, cart);

  try {
    return checkoutStateFrom(cart, await client.checkout.preview({}));
  } catch (error) {
    if (!(error instanceof ORPCError) || !error.defined) throw error;

    return withoutPreview(cart, {
      kind: error.code === "CONFLICT" ? "conflict" : "failed",
      message: error.message,
    });
  }
}
