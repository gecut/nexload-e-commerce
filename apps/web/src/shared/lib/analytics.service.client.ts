import { cleanTrackerPayload } from "./_analytics-payload.util";
import { createAnalyticsQueue, type UmamiTracker } from "./_analytics-queue.service";
import { clientEnv } from "./_env.constants.client";

// Module-level on purpose: one queue per browser tab, shared by the script and every page.
const queue = createAnalyticsQueue({
  isOn: clientEnv.analytics !== null,
  tracker: () => (globalThis as { umami?: UmamiTracker }).umami,
});

/** Counts one event of the shop. Does nothing when statistics are off or blocked, and never throws. */
export const track = queue.track;

/** For the script component: its script is ready, or did not load. */
export const startAnalytics = queue.start;
export const stopAnalytics = queue.stop;

/** The `data-before-send` hook of the tracker: everything it sends passes here first. */
export function cleanBeforeSend(type: string, payload: unknown) {
  return cleanTrackerPayload(type, payload, window.location.origin);
}
