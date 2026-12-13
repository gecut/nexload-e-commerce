import {
  createServiceLogger,
  resolveTraceId,
  safeLogFields,
  TRACE_HEADER,
} from "@repo/observability";

import { validBrowserToken } from "./_log-token.util";

// Browser-only logging. It must not import `logging.service.server.ts` or any `server-only` module.

const FAILURE_WINDOW_MS = 30_000;

const browserLogger = createServiceLogger("web", "browser");

// Module-level on purpose: one dedupe window per browser tab.
const seenFailures = new Map<string, number>();

type BrowserTraceFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
  outcome?: "error" | "success"
  traceId?: string
};

type BrowserErrorFields = {
  component?: string
  digest?: string
  event: string
  operation?: string
  status?: number
  traceId?: string
};

export function browserTraceId (headers?: Headers): string {
  return resolveTraceId(headers?.get(TRACE_HEADER));
}

export function browserFailureKey (fields: { operation?: string; status?: number }): string {
  return `${fields.operation ?? "unknown"}:${fields.status ?? 0}`;
}

/** Reports a key at most once per 30,000 ms; records `now` when it returns true. */
export function shouldReportBrowserFailure (
  key: string,
  now: number,
  seen: Map<string, number>,
): boolean {
  const last = seen.get(key);

  if (last !== undefined && now - last < FAILURE_WINDOW_MS) return false;
  seen.set(key, now);

  return true;
}

export function logBrowserTrace (
  fields: BrowserTraceFields,
  message: string,
): void {
  try {
    const { component, durationMs, event, outcome, traceId: rawTraceId, ...rest } = fields;

    browserLogger.trace(
      safeLogFields({
        ...rest,
        component: validBrowserToken(component) ?? "browser",
        durationMs: Math.max(0, durationMs),
        event,
        outcome: outcome ?? "success",
        service: "web",
        traceId: resolveTraceId(validBrowserToken(rawTraceId)),
      }),
      message,
    );
  } catch {
    // Browser logging must never change the user-visible path.
  }
}

/**
 * Writes one structured line: no error object, message or URL reaches the console.
 * Failures that carry an `operation` (API calls) are deduplicated per operation and status.
 */
export function logBrowserError (
  fields: BrowserErrorFields,
  error: unknown,
  message: string,
): void {
  logBrowserFailure("error", fields, error, message);
}

/** Same line as `logBrowserError` at a chosen level: `warn` for a failure the page handles. */
export function logBrowserFailure (
  level: "error" | "warn",
  fields: BrowserErrorFields,
  error: unknown,
  message: string,
): void {
  try {
    const operation = validBrowserToken(fields.operation);
    const status = typeof fields.status === "number" ? fields.status : 0;

    if (
      operation !== undefined
      && !shouldReportBrowserFailure(
        browserFailureKey({ operation, status, }),
        Date.now(),
        seenFailures,
      )
    ) return;

    const digest = validBrowserToken(fields.digest);

    browserLogger[level](
      {
        component: validBrowserToken(fields.component) ?? "browser",
        ...(digest ? { digest, } : {}),
        errorName: error instanceof Error
          ? validBrowserToken(error.name) ?? "ClientError"
          : "ClientError",
        event: validBrowserToken(fields.event) ?? "web.client.error",
        ...(operation ? { operation, } : {}),
        service: "web",
        status,
        traceId: resolveTraceId(validBrowserToken(fields.traceId)),
      },
      message,
    );
  } catch {
    // Browser logging must never change the user-visible error path.
  }
}
