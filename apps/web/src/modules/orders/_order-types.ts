import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export type OrderDetail = ApiOutputs["orders"]["detail"];
export type OrderSummary = ApiOutputs["orders"]["list"]["items"][number];
