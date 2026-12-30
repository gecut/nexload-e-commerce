import { requireSession } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { loadWishlist } from "./profile.service.server";
import { WishlistPage } from "./wishlist.page.client";

export async function AccountWishlistRoutePage() {
  const { id: memberId } = await requireSession("/profile/wish-list");

  return (
    <FreshVisit memberId={memberId}>
      <WishlistPage initial={await loadWishlist()} />
    </FreshVisit>
  );
}
