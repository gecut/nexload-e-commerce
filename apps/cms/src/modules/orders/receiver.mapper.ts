import type { StaffReceiver } from "@repo/contracts/cms";

import type { Order } from "../../generated/payload-types";

import { streetLine } from "./street-line.util";

/** To whom and where a parcel goes, as staff see it: the address in one line, from the province to the unit. */
export function staffReceiver(snapshot: Order["shippingAddressSnapshot"]): StaffReceiver {
  return {
    address: [snapshot.province, snapshot.city, streetLine(snapshot)].filter(Boolean).join("، "),
    mobile: snapshot.recipientPhone,
    name: `${snapshot.recipientFirstName} ${snapshot.recipientLastName}`.trim(),
    postalCode: snapshot.postalCode,
  };
}
