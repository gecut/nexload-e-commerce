import type { StaffReceiver } from "@repo/contracts/cms";

import type { Order } from "../../generated/payload-types";

/** To whom and where a parcel goes, as staff see it: the address in one line, from the province to the unit. */
export function staffReceiver(snapshot: Order["shippingAddressSnapshot"]): StaffReceiver {
  return {
    address: [
      snapshot.province,
      snapshot.city,
      snapshot.addressLine,
      `پلاک ${snapshot.plaque}`,
      snapshot.unit ? `واحد ${snapshot.unit}` : null,
    ].filter(Boolean).join("، "),
    mobile: snapshot.recipientPhone,
    name: `${snapshot.recipientFirstName} ${snapshot.recipientLastName}`,
    postalCode: snapshot.postalCode,
  };
}
