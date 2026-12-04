import type { PaymentResult } from "./complete-gateway-payment";

import { cms } from "../../lib/cms";
import { logApiError, logApiTrace, withApiJobLogging } from "../../lib/logging";
import { completeZibalPayment } from "./complete-gateway-payment";

type ReconcilerDeps = {
  complete(reference: string): Promise<PaymentResult>
  listStale(): Promise<Array<{ provider: string, providerReference: string }>>
};

type ReconcileSummary = { completed: number, failed: number, scanned: number };

/**
 * Completes every stale verification once; an attempt that stays pending or throws counts as failed.
 * The completer logs a pending attempt itself, so only a throw is logged here.
 */
export async function reconcileOnce (deps: ReconcilerDeps): Promise<ReconcileSummary> {
  const stale = await deps.listStale();
  let completed = 0;
  let failed = 0;

  for (const attempt of stale) {
    const startedAt = Date.now();

    try {
      const result = await deps.complete(attempt.providerReference);

      if (result.outcome === "pending") failed += 1;
      else completed += 1;
    } catch (error) {
      failed += 1;
      logApiError(
        {
          component: "payment-reconciler",
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          event: "payment.reconciler.attempt_failed",
          provider: attempt.provider,
          providerReference: attempt.providerReference,
        }, error, "Stale payment verification could not be completed"
      );
    }
  }

  return { completed, failed, scanned: stale.length, };
}

const reconcilerDeps: ReconcilerDeps = {
  complete: completeZibalPayment,
  // Zibal is the only gateway the API creates attempts for (`payments.createAttempt`).
  listStale: async () => (await cms.operations.payments.listStaleVerifications({}))
    .filter((attempt) => attempt.provider === "zibal"),
};

async function runTick (deps: ReconcilerDeps): Promise<void> {
  const startedAt = Date.now();

  try {
    const summary = await reconcileOnce(deps);

    if (summary.scanned === 0) return;
    logApiTrace(
      {
        component: "payment-reconciler",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "payment.reconciler.completed",
        ...summary,
      }, "Payment reconciler run completed"
    );
  } catch (error) {
    logApiError(
      {
        component: "payment-reconciler",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "payment.reconciler.failed",
      }, error, "Payment reconciler run failed"
    );
  }
}

/**
 * Runs the reconciler every `intervalMs`; a tick is skipped while the previous one still runs.
 * `stop()` ends the schedule and resolves once the tick in flight, if any, has finished.
 */
export function startVerificationReconciler (options: {
  deps?: ReconcilerDeps
  intervalMs: number
}): { stop(): Promise<void> } {
  const deps = options.deps ?? reconcilerDeps;
  let inFlight: Promise<void> | null = null;
  const timer = setInterval(
    () => {
      if (inFlight) return;
      const tick = withApiJobLogging(
        "payment-reconciler", () => runTick(deps)
      ).finally(() => {
        inFlight = null;
      });
      inFlight = tick;
    }, options.intervalMs
  );

  return {
    stop: async () => {
      clearInterval(timer);
      await inFlight;
    },
  };
}
