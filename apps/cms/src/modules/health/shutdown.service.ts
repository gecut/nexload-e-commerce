import type { Payload } from "payload";

import { createServiceLogger, writeError, writeSuccess, writeWarn } from "@repo/observability";

/** Longer than the readiness probe needs to take the process out of the load balancer. */
const DRAIN_MS = process.env.NODE_ENV === "production" ? 5_000 : 0;
const FLUSH_LIMIT_MS = 5_000;

/**
 * Delivers what the saves left in memory, then closes the database. The order counts: a callback can add tags to the
 * revalidator and can use the database.
 */
async function stopCms(payload: Payload): Promise<void> {
  const { flushAfterCommit } = await import("@nexload-sdk/payload-hooks");
  const { revalidator } = await import("@/modules/integration");

  if (!await flushAfterCommit(payload, { timeoutMs: FLUSH_LIMIT_MS })) {
    writeWarn(
      createServiceLogger("cms", "lifecycle"),
      { event: "cms.lifecycle.callbacks_abandoned" },
      "Some after-commit callbacks still run",
    );
  }
  // It logs the pages that it gives up; they keep their old content until their cache time ends.
  await revalidator.flush({ timeoutMs: FLUSH_LIMIT_MS });
  await payload.destroy();
}

/** Ends the process of the CMS after its open work, for the signal handler in `instrumentation.ts`. */
export async function shutdownCms(signal: string): Promise<void> {
  const logger = createServiceLogger("cms", "lifecycle");
  const startedAt = Date.now();
  const facts = () => ({ component: "lifecycle", durationMs: Date.now() - startedAt, event: "cms.lifecycle", service: "cms", signal, traceId: signal });

  writeWarn(logger, { event: "cms.lifecycle", signal }, "Starting graceful shutdown");
  try {
    await new Promise((resolve) => {
      setTimeout(resolve, DRAIN_MS);
    });
    const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@/payload.config")]);

    // The instance of the routes: Payload keeps it once per process.
    await stopCms(await getPayload({ config }));
    writeSuccess(logger, facts(), "CMS stopped");
  } catch (error) {
    writeError(logger, facts(), error, "CMS graceful shutdown failed");
    process.exitCode = 1;
  } finally {
    // Next.js holds the process with a server that nothing here can reach.
    process.exit();
  }
}
