import { AddressesPage } from "@/modules/account";
import { loadAddresses } from "@/modules/account/server";
import { requireSession } from "@/shared/lib/server";

export default async function ProfileAddressesPage() {
  await requireSession("/profile/addresses");

  return <AddressesPage initial={await loadAddresses()} />;
}
