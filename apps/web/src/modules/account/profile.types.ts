import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export type AccountAddress = ApiOutputs["customers"]["listAddresses"][number];
export type NotificationsResult = ApiOutputs["notifications"]["list"];
export type WishlistProduct = ApiOutputs["wishlist"]["list"][number];

export type ProfileOverviewData = {
  addressCount: number
  latestOrder: ApiOutputs["orders"]["list"]["items"][number] | null
  unreadCount: number
  user: ApiOutputs["auth"]["me"]
  wishlistCount: number
};
