import type { SeedCatalog } from "../catalog";
import type { SeedClock } from "../seed-clock";
import type { SeedRuntime } from "../seed-helpers";
import type { SourceProduct } from "../source-data";
import type { DemoStaff } from "./staff";

import { seedAlerts } from "./alerts";
import { seedBaskets } from "./baskets";
import { checkDemoShop } from "./check/run";
import { seedCustomOrderCatalog } from "./custom-order-catalog";
import { seedCustomOrders } from "./custom-orders";
import { seedCustomers } from "./customers";
import { seedDiscounts } from "./discounts";
import { refuseRealShop } from "./guard";
import { seedInquiries } from "./inquiries";
import { seedLegalTexts } from "./legal-texts";
import { seedOrders } from "./orders";
import { closeOutbox } from "./outbox";
import { seedReviews } from "./reviews";
import { refreshCatalogNumbers, seedHiddenProducts, seedSales } from "./sales";
import { demoPassword, seedStaff } from "./staff";
import { openingStock, seedStock } from "./stock";

/** The first step of a demo run. The shop is checked before the staff are written. */
export async function seedDemoStaff(runtime: SeedRuntime, clock: SeedClock): Promise<DemoStaff> {
  await refuseRealShop(runtime.payload);

  return seedStaff(runtime.payload, clock, {
    now: runtime.now,
    password: demoPassword(process.env),
    summary: runtime.summary,
  });
}

/** A shop with two months of life. The stories run through the shop's own operations, at the time they tell of. */
export async function seedDemo(
  runtime: SeedRuntime,
  clock: SeedClock,
  { catalog, products, staff }: { catalog: SeedCatalog; products: readonly SourceProduct[]; staff: DemoStaff },
): Promise<void> {
  const customers = await seedCustomers(runtime, clock, demoPassword(process.env));
  const shop = { ...customers, ...staff, catalog, clock, };

  const opening = openingStock(products, catalog);

  await seedStock(runtime, opening);
  await seedSales(runtime, catalog);
  await seedDiscounts(runtime, clock, catalog);
  await seedOrders(runtime, shop);
  await seedReviews(runtime, shop);
  await seedCustomOrderCatalog(runtime, catalog);
  await seedCustomOrders(runtime, shop);
  await seedAlerts(runtime, clock, shop);
  await seedInquiries(runtime, shop);
  await seedBaskets(runtime, shop);
  await seedLegalTexts(runtime);
  await seedHiddenProducts(runtime, catalog);
  await refreshCatalogNumbers(runtime, clock);
  await closeOutbox(runtime);
  await checkDemoShop(runtime, opening);
}
