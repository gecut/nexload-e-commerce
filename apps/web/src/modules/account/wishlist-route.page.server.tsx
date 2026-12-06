import { requireSession } from "@/shared/lib/server";

import { loadWishlist } from "./profile.service.server";
import { WishlistPage } from "./wishlist.page.client";

export async function AccountWishlistRoutePage() {
  await requireSession("/profile/wish-list");

  return <WishlistPage initial={await loadWishlist()} />;
}
