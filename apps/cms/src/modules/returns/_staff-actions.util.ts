import type { StaffReturnView } from "@repo/contracts/cms";
import type { ReturnStatus } from "@repo/schema/returns/labels";

import { match, P } from "ts-pattern";

/** What an admin can do with a request in this status. The handlers and the panel both ask this one rule. */
export function returnActions(status: ReturnStatus): StaffReturnView["actions"] {
  return match(status)
    .with("pending", (): StaffReturnView["actions"] => ["approve", "reject"])
    .with("approved", (): StaffReturnView["actions"] => ["close"])
    .with(P.union("rejected", "closed"), (): StaffReturnView["actions"] => [])
    .exhaustive();
}
