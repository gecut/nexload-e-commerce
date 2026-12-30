import { requireSession } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { AddressesPage } from "./addresses.page.client";
import { loadAddresses } from "./profile.service.server";

export async function AccountAddressesRoutePage() {
  const { id: memberId } = await requireSession("/profile/addresses");

  return (
    <FreshVisit memberId={memberId}>
      <AddressesPage initial={await loadAddresses()} />
    </FreshVisit>
  );
}
