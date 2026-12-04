import type { ContractRouterClient, InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;
type ApiClient = ContractRouterClient<ApiContract>;

export type CheckoutAddress = ApiOutputs["customers"]["listAddresses"][number];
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
  customers: Pick<ApiClient["customers"], "listAddresses">
};

/** Cart, addresses and a preview for the default address with its first shipping method. */
export async function resolveCheckoutState(client: CheckoutClient): Promise<CheckoutState> {
  const [cart, addresses] = await Promise.all([
    client.cart.get({}),
    client.customers.listAddresses({}),
  ]);
  const selectedAddress = addresses.find((item) => item.isDefault) ?? addresses[0];

  if (!selectedAddress || cart.items.length === 0) {
    return { addressId: "", addresses, cart, preview: null, shippingMethodId: "", };
  }

  const initial = await client.checkout.preview({ addressId: selectedAddress.id });
  const initialShipping = initial.availableShippingMethods[0];
  const preview = initialShipping
    ? await client.checkout.preview({
      addressId: selectedAddress.id,
      shippingMethodId: initialShipping.id,
    })
    : initial;

  return {
    addressId: String(selectedAddress.id),
    addresses,
    cart,
    preview,
    shippingMethodId: String(initialShipping?.id ?? ""),
  };
}
