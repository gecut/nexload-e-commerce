import type { ContractRouterClient, InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;
type ApiClient = ContractRouterClient<ApiContract>;

export type CheckoutAddress = ApiOutputs["checkout"]["preview"]["addresses"][number];
export type CheckoutCart = ApiOutputs["cart"]["get"];
export type CheckoutPreview = ApiOutputs["checkout"]["preview"];

export type CheckoutState = {
  addressId: string
  addresses: CheckoutAddress[]
  cart: CheckoutCart
  preview: CheckoutPreview | null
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
    shippingMethodId: String(preview.selectedShippingMethodId ?? ""),
  };
}

/** The cart and one preview with the server's default address and first shipping method. */
export async function resolveCheckoutState(client: CheckoutClient): Promise<CheckoutState> {
  const cart = await client.cart.get({});

  // The preview rejects an empty cart, so the panel shows the empty state without one.
  if (cart.items.length === 0) {
    return { addressId: "", addresses: [], cart, preview: null, shippingMethodId: "", };
  }

  return checkoutStateFrom(cart, await client.checkout.preview({}));
}
