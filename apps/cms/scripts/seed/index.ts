import { getPayload } from "payload";

import config from "@/payload.config";

import { parseSeedLevel, seedRefusal } from "./level";
import { runSeed } from "./run";

// `payload run` removes its own words, so what is left is the level.
const level = parseSeedLevel(process.argv.slice(2));
const refusal = seedRefusal(level, process.env.NODE_ENV);

if (refusal) throw new Error(refusal);

const payload = await getPayload({ config, });

try {
  const startedAt = performance.now();
  const summary = await runSeed(payload, level);

  payload.logger.info({
    durationMs: Math.round(performance.now() - startedAt),
    event: "cms.seed.completed",
    level,
    outcome: "success",
    summary,
  }, "Seed completed");
} finally {
  await payload.destroy();
}
