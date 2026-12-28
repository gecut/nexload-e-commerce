import type { SeedCatalog } from "../catalog";
import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";

import { daysBefore, requiredMapValue, SEED_CONTEXT, upsert } from "../seed-helpers";
import { demoProducts } from "./order-scenarios";

const percentage = { fixedAmount: null, kind: "percentage", } as const;
const fixed = { basisPoints: null, kind: "fixed", maxDiscount: null, } as const;

/** Codes for everything, for one product and for one category; one is over. `from` and `until` are days from the run. */
const rows = [
  { ...percentage, basisPoints: 1_000, code: "welcome10", from: -120, maxDiscount: 500_000, minSubtotal: 500_000, perCustomerLimit: 1, scope: "all", until: 365, usageLimit: 1_000, },
  { ...fixed, code: "hediye50", fixedAmount: 50_000, from: -60, minSubtotal: 400_000, perCustomerLimit: 2, scope: "all", until: 90, usageLimit: 300, },
  { ...percentage, basisPoints: 1_500, code: "tahrir15", from: -45, maxDiscount: 800_000, minSubtotal: 750_000, perCustomerLimit: 3, scope: "categories", until: 75, usageLimit: 500, },
  { ...fixed, code: "saat200", fixedAmount: 200_000, from: -30, minSubtotal: 1_000_000, perCustomerLimit: 2, scope: "products", until: 60, usageLimit: 200, },
  { ...fixed, code: "paeez100", fixedAmount: 100_000, from: -110, minSubtotal: 400_000, perCustomerLimit: 1, scope: "all", until: -65, usageLimit: 100, },
] as const;

/** A code is written once and then belongs to the staff. A code with targets is switched on after it has them. */
export async function seedDiscounts(runtime: SeedRuntime, clock: SeedClock, catalog: SeedCatalog): Promise<void> {
  for (const { from, scope, until, ...row } of rows) {
    const where = { code: { equals: row.code, }, };

    if ((await runtime.payload.count({ collection: "discounts", overrideAccess: true, where, })).totalDocs > 0) continue;
    clock.moveTo(daysBefore(runtime.now, -from + 1));
    const discount = await upsert(runtime, "discounts", where, {
      ...row,
      active: scope === "all",
      endsAt: daysBefore(runtime.now, -until).toISOString(),
      scope,
      startsAt: daysBefore(runtime.now, -from).toISOString(),
    });

    if (scope === "all") continue;
    if (scope === "products") {
      const product = requiredMapValue(catalog.productsBySlug, demoProducts.watch).id;

      await upsert(runtime, "discount-products", { discount: { equals: discount.id, }, }, { discount: discount.id, product, });
    } else {
      const category = requiredMapValue(catalog.categoriesByTitle, "desk-stationery").id;

      await upsert(runtime, "discount-categories", { discount: { equals: discount.id, }, }, { category, discount: discount.id, });
    }
    await runtime.payload.update({
      collection: "discounts",
      context: SEED_CONTEXT,
      data: { active: true, },
      id: discount.id,
      overrideAccess: true,
      user: runtime.admin,
    });
  }
  clock.moveTo(runtime.now);
}
