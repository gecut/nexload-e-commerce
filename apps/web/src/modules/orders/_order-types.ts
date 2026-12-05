import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export type OrderDetail = ApiOutputs["orders"]["detail"];
export type OrderPage = ApiOutputs["orders"]["list"];
export type OrderSummary = OrderPage["items"][number];
