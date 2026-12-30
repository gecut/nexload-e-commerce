import "server-only";

import { serverApi } from "@/shared/lib/server";

import type { CheckoutState } from "./_state.types";

import { resolveCheckoutState } from "./_state.service";

export async function loadCheckoutPreview(): Promise<CheckoutState> {
  return resolveCheckoutState(await serverApi());
}
