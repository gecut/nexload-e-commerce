import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export type OrderDetail = ApiOutputs["orders"]["detail"];
export type OrderPage = ApiOutputs["orders"]["list"];
export type OrderSummary = OrderPage["items"][number];
export type OrderReceipt = ApiOutputs["orders"]["receipt"];
export type OrderRefund = OrderDetail["refunds"][number];
export type OrderReturn = OrderDetail["returns"][number];
export type ReturnOptions = ApiOutputs["returns"]["options"];
