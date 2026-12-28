import type { Payload } from "payload";

import type { SeedLevel } from "./level";
import type { SeedRuntime, SeedSummary } from "./seed-helpers";

import { seedCatalog } from "./catalog";
import { seedContent } from "./content";
import { seedEssential } from "./essential";
import { includesLevel } from "./level";
import { withSeedClock } from "./seed-clock";
import { loadSourceData } from "./source-data";

/** Writes the level and the levels before it. `now` is the time the dates count from. */
export async function runSeed(payload: Payload, level: SeedLevel, now = new Date()): Promise<SeedSummary> {
  const runtime: SeedRuntime = { admin: null, now, payload, summary: {}, };

  // The demo code stays unloaded on a real shop.
  const demo = level === "demo" ? await import("./demo/run") : null;

  await withSeedClock(async (clock) => {
    clock.moveTo(now);
    // The demo staff come first: they are the authors of everything that follows.
    const staff = demo ? await demo.seedDemoStaff(runtime, clock) : null;

    if (staff) runtime.admin = staff.admin;
    await seedEssential(runtime);
    if (!includesLevel(level, "catalog")) return;
    const source = await loadSourceData();
    const catalog = await seedCatalog(runtime, clock, source.products, source.posts);

    await seedContent(runtime, clock, source.posts, catalog.mediaByPath);
    if (demo && staff) await demo.seedDemo(runtime, clock, { catalog, products: source.products, staff, });
  });

  return runtime.summary;
}
