import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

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
  /** With an empty cart: the order that still waits for its payment, because the cart may have become that order. */
  waitingOrderId: null | number | string
};
