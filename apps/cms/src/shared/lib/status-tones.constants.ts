import type { Config } from "@/generated/payload-types";

export type StatusTone = "danger" | "neutral" | "success" | "waiting";

type Collections = Config["collections"];
/** The values of the field `status`; the check of a gateway calls it `outcome`. */
type StatusOf<Slug extends keyof Collections> = Collections[Slug] extends { status?: infer Status }
  ? Extract<Status, string>
  : Collections[Slug] extends { outcome: infer Outcome } ? Extract<Outcome, string> : never;
type ToneMap = { [Slug in keyof Collections]?: { [Status in StatusOf<Slug>]?: Exclude<StatusTone, "neutral"> } };

/*
 * Every status that is not grey. `waiting` repeats the waiting queues of `admin/work-queues`, because this folder
 * imports nothing from `admin/`; the test of the queues holds both together.
 */
const statusTones: ToneMap = {
  "custom-orders": {
    delivered: "success",
    "deposit-paid": "waiting",
    "design-review": "waiting",
    "ready-to-ship": "waiting",
  },
  customers: { active: "success" },
  inquiries: { new: "waiting", resolved: "success" },
  "order-refunds": { paid: "success", pending: "waiting" },
  "order-returns": { approved: "waiting", closed: "success", pending: "waiting" },
  orders: { delivered: "success", paid: "waiting", processing: "waiting" },
  "payment-attempts": { failed: "danger", paid: "success" },
  "payment-invoices": { paid: "success" },
  "payment-refunds": { failed: "danger", succeeded: "success" },
  "payment-tasks": { failed: "danger", succeeded: "success" },
  "payment-verifications": { failed: "danger", succeeded: "success" },
  payments: { failed: "danger", paid: "success" },
  products: { published: "success" },
  reviews: { approved: "success", pending: "waiting" },
  "sms-messages": { failed: "danger", sent: "success" },
  staff: { active: "success" },
};

/** The colour of a status: orange waits for staff, green finished well or is open, red failed, and everything else is grey. */
export function statusTone(collection: string, status: string): StatusTone {
  const tones: Record<string, Record<string, StatusTone> | undefined> = statusTones;

  return tones[collection]?.[status] ?? "neutral";
}
