import { AddressesPage } from "@/modules/profile";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileAddressesPage() {
  await requireSession("/profile/addresses");

  return <AddressesPage />;
}
