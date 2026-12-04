import { AddressesPage } from "@/modules/profile";
import { loadAddresses } from "@/modules/profile/server";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileAddressesPage() {
  await requireSession("/profile/addresses");

  return <AddressesPage initial={await loadAddresses()} />;
}
