import { WishlistPage } from "@/modules/profile";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileWishlistPage() {
  await requireSession("/profile/wish-list");

  return <WishlistPage />;
}
