import { WishlistPage } from "@/modules/account";
import { loadWishlist } from "@/modules/account/server";
import { requireSession } from "@/shared/lib/server";

export default async function ProfileWishlistPage() {
  await requireSession("/profile/wish-list");

  return <WishlistPage initial={await loadWishlist()} />;
}
