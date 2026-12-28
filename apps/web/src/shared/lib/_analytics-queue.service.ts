import { type AnalyticsEvent, type AnalyticsPayload, analyticsPayload } from "./_analytics-payload.util";

/** The part of `window.umami` the shop calls. */
export type UmamiTracker = { track: (name: string, data: Record<string, number>) => unknown };

type AnalyticsQueueDeps = {
  isOn: boolean;
  /** The tracker, once its script has run. */
  tracker: () => undefined | UmamiTracker;
};

/** A page sends a few events; the limit only matters when the script never answers. */
const waitingLimit = 20;

/**
 * Hands events to the tracker and keeps the early ones until its script is ready. Statistics are never worth a broken
 * page: when they are off or blocked every call does nothing, and no call throws.
 */
export function createAnalyticsQueue({ isOn, tracker }: AnalyticsQueueDeps) {
  let isStopped = !isOn;
  let waiting: AnalyticsPayload[] = [];

  function send(target: UmamiTracker, { data, name }: AnalyticsPayload) {
    // Not logged: a blocked request is a choice of the visitor, not a failure of the shop.
    try {
      Promise.resolve(target.track(name, data)).catch(() => undefined);
    } catch {
      // The same, for a tracker that throws at once.
    }
  }

  function stop() {
    isStopped = true;
    waiting = [];
  }

  return {
    /** The script has run: sends what waited. Without a tracker a blocker answered in its place. */
    start() {
      const target = tracker();

      if (isStopped) return;
      if (!target) {
        stop();

        return;
      }
      const early = waiting;
      waiting = [];
      for (const payload of early) send(target, payload);
    },
    /** The script did not load. */
    stop,
    track(event: AnalyticsEvent) {
      if (isStopped) return;
      const payload = analyticsPayload(event);
      const target = tracker();

      if (payload === null) return;
      if (target) send(target, payload);
      else if (waiting.length < waitingLimit) waiting.push(payload);
    },
  };
}
