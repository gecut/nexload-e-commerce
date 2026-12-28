import type { Where } from "payload";

import type { SeedRuntime } from "../seed-helpers";
import type { DemoShop } from "./orders";

import { daysBefore, requiredMapValue, requiredSeedValue, upsert } from "../seed-helpers";
import { demoProducts as p } from "./order-scenarios";

const carts = [
  { buyer: "+989130000001", day: 0.1, lines: [[p.whiteCap, 0, 2], [p.earmuffsPremium, 0, 1]], },
  { buyer: "+989120000011", day: 1.2, lines: [[p.heartbeat, 0, 6]], },
  { buyer: "+989350000021", day: 3.4, lines: [[p.daisy, 0, 1], [p.teddyPom, 0, 1], [p.scarf, 0, 1]], },
  { buyer: "+989130000103", day: 6.5, lines: [[p.baseball, 0, 1]], },
] as const;

const wishes = [
  { buyer: "+989130000001", day: 9, slugs: [p.bow, p.denim, p.hiking], },
  { buyer: "+989120000011", day: 14, slugs: [p.earmuffsPremium, p.baseball], },
  { buyer: "+989350000021", day: 5, slugs: [p.sportFleece, p.printed], },
  { buyer: "+989130000101", day: 21, slugs: [p.bow, p.sportFleece], },
  { buyer: "+989130000105", day: 2, slugs: [p.daisy], },
] as const;

/** What people have in their cart and on their wishlist now. A cart that exists keeps what is in it. */
export async function seedBaskets(runtime: SeedRuntime, { catalog, clock, customersByPhone }: DemoShop): Promise<void> {
  for (const { buyer, day, lines } of carts) {
    const customer = requiredMapValue(customersByPhone, buyer).id;
    const where: Where = { and: [{ customer: { equals: customer, }, }, { status: { equals: "active", }, }], };

    if ((await runtime.payload.count({ collection: "carts", overrideAccess: true, where, })).totalDocs > 0) continue;
    clock.moveTo(daysBefore(runtime.now, day));
    const cart = await upsert(runtime, "carts", where, { customer, status: "active", });

    for (const [slug, index, quantity] of lines) {
      const variant = requiredSeedValue(requiredMapValue(catalog.variantsByProductSlug, slug)[index], `variant ${index} of ${slug}`).id;

      await upsert(
        runtime,
        "cart-items",
        { and: [{ cart: { equals: cart.id, }, }, { variant: { equals: variant, }, }], },
        { cart: cart.id, quantity, variant, },
      );
    }
  }
  for (const { buyer, day, slugs } of wishes) {
    clock.moveTo(daysBefore(runtime.now, day));
    const customer = requiredMapValue(customersByPhone, buyer).id;

    for (const slug of slugs) {
      const product = requiredMapValue(catalog.productsBySlug, slug).id;

      await upsert(
        runtime,
        "wishlist-items",
        { and: [{ customer: { equals: customer, }, }, { product: { equals: product, }, }], },
        { customer, product, },
      );
    }
  }
  clock.moveTo(runtime.now);
}
