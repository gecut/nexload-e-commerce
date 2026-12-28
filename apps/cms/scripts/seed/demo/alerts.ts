import type { Where } from "payload";

import type { StockAlert } from "@/generated/payload-types";

import type { SeedCatalog } from "../catalog";
import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";
import type { DemoCustomers } from "./customers";

import { daysBefore, recordSeedAction, requiredMapValue, requiredSeedValue, SEED_CONTEXT } from "../seed-helpers";
import { demoProducts } from "./order-scenarios";
import { demoBuyers, demoVisitors } from "./people";

type AlertGroup = {
  /** The newest and the oldest request, in days before the run. A model sold out before the oldest one. */
  days: readonly [newest: number, oldest: number]
  people: number
  slug: string
  status: StockAlert["status"]
  variant: number
};

const groups: readonly AlertGroup[] = [
  { days: [0.2, 35], people: 17, slug: demoProducts.bow, status: "waiting", variant: 0, },
  { days: [1.3, 19], people: 8, slug: demoProducts.bow, status: "waiting", variant: 1, },
  { days: [0.6, 8], people: 3, slug: demoProducts.bow, status: "waiting", variant: 2, },
  { days: [0.4, 9], people: 11, slug: demoProducts.sportFleece, status: "waiting", variant: 1, },
  { days: [5, 30], people: 6, slug: demoProducts.beret, status: "notified", variant: 2, },
  { days: [4, 15], people: 4, slug: demoProducts.daisy, status: "notified", variant: 0, },
  { days: [2, 12], people: 4, slug: demoProducts.earmuffs, status: "cancelled", variant: 1, },
];

/** The shop told them this long after they asked. */
const NOTIFIED_AFTER_DAYS = 3;

/** The day of each request of a group, the longest waiting first; nobody asks before the day after joining. */
export function requestDays({ days: [newest, oldest], people }: Pick<AlertGroup, "days" | "people">, joinedDaysAgo: readonly number[]): number[] {
  return Array.from({ length: people, }, (_, index) => {
    const day = oldest - ((oldest - newest) * index) / Math.max(people - 1, 1);

    return Math.min(day, requiredSeedValue(joinedDaysAgo[index], "a person who waits") - 1);
  });
}

/** People who wait for a sold-out model, who were told that it is back, and who no longer want to know. */
export async function seedAlerts(
  runtime: SeedRuntime,
  clock: SeedClock,
  { catalog, customersByPhone }: Pick<DemoCustomers, "customersByPhone"> & { catalog: SeedCatalog },
): Promise<void> {
  const people = [...demoVisitors, ...demoBuyers];

  for (const [groupIndex, group] of groups.entries()) {
    const variant = requiredSeedValue(requiredMapValue(catalog.variantsByProductSlug, group.slug)[group.variant], group.slug).id;
    // Every group starts with somebody else, so one person does not wait for everything.
    const first = (groupIndex * 5) % people.length;
    const waiting = [...people.slice(first), ...people.slice(0, first)].slice(0, group.people);
    const days = requestDays(group, waiting.map(({ joinedDaysAgo }) => joinedDaysAgo));

    for (const [index, { phone }] of waiting.entries()) {
      const customer = requiredMapValue(customersByPhone, phone).id;
      const where: Where = { and: [{ customer: { equals: customer, }, }, { variant: { equals: variant, }, }], };

      if ((await runtime.payload.count({ collection: "stock-alerts", overrideAccess: true, where, })).totalDocs > 0) continue;
      const requestedAt = daysBefore(runtime.now, requiredSeedValue(days[index], "the day of a request"));

      clock.moveTo(requestedAt);
      await runtime.payload.create({
        collection: "stock-alerts",
        context: SEED_CONTEXT,
        data: {
          customer,
          notifiedAt: group.status === "notified"
            ? daysBefore(requestedAt, -NOTIFIED_AFTER_DAYS).toISOString()
            : null,
          requestedAt: requestedAt.toISOString(),
          status: group.status,
          variant,
        },
        overrideAccess: true,
      });
      recordSeedAction(runtime.summary, "stock-alerts", "created");
    }
  }
  clock.moveTo(runtime.now);
}
