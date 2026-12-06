import { requireSession } from "@/shared/lib/server";

import { AddressesPage } from "./addresses.page.client";
import { loadAddresses } from "./profile.service.server";

export async function AccountAddressesRoutePage() {
  await requireSession("/profile/addresses");

  return <AddressesPage initial={await loadAddresses()} />;
}
