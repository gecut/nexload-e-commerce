import type { ContractRouterClient, InferContractRouterInputs, InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;
type ApiClient = ContractRouterClient<ApiContract>;

export type CheckoutAddress = ApiOutputs["checkout"]["preview"]["addresses"][number];
export type CheckoutCart = ApiOutputs["cart"]["get"];
export type CheckoutPreview = ApiOutputs["checkout"]["preview"];

/** Why there is no preview: a conflict (stock, a changed cart) sends the shopper to the cart; any other failure can retry. */
export type CheckoutPreviewFailure = { kind: "conflict" | "failed"; message: string };

export type CheckoutState = {
  addressId: string
  addresses: CheckoutAddress[]
  cart: CheckoutCart
  preview: CheckoutPreview | null
  previewFailure: CheckoutPreviewFailure | null
  shippingMethodId: string
};

/** The calls the first checkout state needs; the browser `api` and `serverApi()` both satisfy it. */
export type CheckoutClient = {
  cart: Pick<ApiClient["cart"], "get">
  checkout: Pick<ApiClient["checkout"], "preview">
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
  };
}

function withoutPreview(cart: CheckoutCart, previewFailure: CheckoutPreviewFailure | null): CheckoutState {
  return { addressId: "", addresses: [], cart, preview: null, previewFailure, shippingMethodId: "" };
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
  if (cart.items.length === 0) return withoutPreview(cart, null);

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
