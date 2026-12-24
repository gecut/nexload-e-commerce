import type { CollectionSlug, PayloadRequest, Where } from "payload";

import { readSmsCredit, readSmsSettings } from "@/modules/sms";
import { startOfTehranDay } from "@/shared/lib";

const DAY_MS = 24 * 60 * 60_000;

/** An event that is younger than this may still be on its way to the order. */
const STUCK_AFTER_MS = 10 * 60_000;

export type SystemHealth = {
  /** In Rial. Null: never read, or the last read failed. */
  credit: number | null;
  creditReadAt: string | null;
  failedSms: number;
  smsEnabled: boolean;
  /** A customer paid, and the order did not move. */
  stuckPayments: number;
  /** Paid too late, or with another amount. */
  unusualPayments: number;
};

/**
 * The SMS credit and switch, and how many recent faults SMS and payments have. Call it only for an admin: the SMS
 * settings are read as the system.
 */
export async function readSystemHealth(req: PayloadRequest, now = new Date()): Promise<SystemHealth> {
  // The cards share `req` at the same time, and Payload writes to the request it gets. So each read of the settings
  // has a request of its own, and the counts have none.
  const ownRequest = () => ({ payload: req.payload, user: req.user }) as PayloadRequest;

  const [{ enabled }, { credit, readAt }, failedSms, unusualPayments, stuckPayments] = await Promise.all([
    readSmsSettings(ownRequest()),
    readSmsCredit(ownRequest()),
    countRows(req, "sms-messages", {
      status: { equals: "failed" },
      // The time it failed. It may have been queued long before.
      updatedAt: { greater_than_equal: new Date(now.getTime() - DAY_MS).toISOString() },
    }),
    countRows(req, "payment-settlements", {
      createdAt: { greater_than_equal: startOfTehranDay(now, 29).toISOString() },
      kind: { in: ["late", "mismatch"] },
    }),
    countRows(req, "payment-events", {
      createdAt: { less_than: new Date(now.getTime() - STUCK_AFTER_MS).toISOString() },
      dispatchedAt: { exists: false },
      name: { equals: "onInvoicePaid" },
    }),
  ]);

  return { credit, creditReadAt: readAt, failedSms, smsEnabled: enabled, stuckPayments, unusualPayments };
}

async function countRows(req: PayloadRequest, collection: CollectionSlug, where: Where): Promise<number> {
  const { totalDocs } = await req.payload.count({ collection, overrideAccess: false, user: req.user, where });

  return totalDocs;
}
