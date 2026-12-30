import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

export type CartData = InferContractRouterOutputs<ApiContract>["cart"]["get"];
export type CartItemData = CartData["items"][number];
export type CartItemId = CartItemData["id"];
export type CartVariantId = CartItemData["variant"]["id"];

export type CartStatus = "error" | "idle" | "ready";
