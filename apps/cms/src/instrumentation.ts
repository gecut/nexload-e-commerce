import type { Instrumentation } from "next";

import {
  configureServiceLogger,
  createServiceLogger,
  resolveTraceId,
  safePath,
  TRACE_HEADER,
  writeError,
} from "@repo/observability";

type OnRequestError = Instrumentation.onRequestError;

/**
 * Takes the place of the signal handler of Next.js, which ends the process at once and with it the messages to the
 * storefront that still wait. `NEXT_MANUAL_SIG_HANDLE` turns that one off; the image and `pnpm start` set it.
 */
function closeOnSignal (): void {
  let closing: Promise<void> | undefined;

  // `on` and not `once`: without a listener a second signal would end the process at once.
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      closing ??= import("@/modules/health").then(({ shutdownCms }) => shutdownCms(signal));
    });
  }
}

export function register (): void {
  configureServiceLogger("cms");
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_MANUAL_SIG_HANDLE) closeOnSignal();
}

/**
 * A page, its layout and its title often fail with the same error, and Next tells of each. The errors stand by the
 * headers, because only they are the same object in every call for one request. A later request logs the error again.
 */
const loggedErrors = new WeakMap<object, WeakSet<object>>();

function isLogged(headers: object, error: object): boolean {
  const errors = loggedErrors.get(headers) ?? new WeakSet<object>();
  const isKnown = errors.has(error);

  loggedErrors.set(headers, errors.add(error));

  return isKnown;
}

/** The only place that hears of a page of the panel that failed on the server. A route logs its own failure. */
export const onRequestError: OnRequestError = (error, request, context) => {
  if (context.routeType === "route") return;
  if (typeof error === "object" && error !== null && isLogged(request.headers, error)) return;

  const traceHeader = request.headers[TRACE_HEADER];

  writeError(
    createServiceLogger("cms", "page"),
    {
      component: "page",
      durationMs: 0,
      event: "cms.page.failed",
      method: request.method,
      path: safePath(request.path),
      routePath: safePath(context.routePath),
      routeType: context.routeType,
      service: "cms",
      traceId: resolveTraceId(Array.isArray(traceHeader) ? traceHeader[0] : traceHeader),
    },
    error,
    "A page of the panel failed",
  );
};
