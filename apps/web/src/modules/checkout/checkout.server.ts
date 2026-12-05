import "server-only";

import { serverApi } from "@/shared/lib/api.server";

import { type CheckoutState, resolveCheckoutState } from "./_checkout-state";

export async function loadCheckoutPreview(): Promise<CheckoutState> {
  return resolveCheckoutState(await serverApi());
}
