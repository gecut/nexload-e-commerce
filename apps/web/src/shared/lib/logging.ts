import type { Logger } from "@repo/observability";

import {
  createServiceLogger,
  resolveTraceId,
  safePath,
  serializeLogError,
  TRACE_HEADER,
  writeError,
  writeTrace,
  writeWarn,
} from "@repo/observability";

const rootLogger = createServiceLogger("web", "runtime");

type WebTraceFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
  outcome?: "error" | "success"
  traceId?: string
};

type WebErrorFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
  traceId?: string
};

function validBrowserToken (value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;

  return /^[A-Za-z0-9][A-Za-z0-9._~-]{0,127}$/u.test(value)
    ? value
    : undefined;
}

export function webLogger (component = "runtime"): Logger {
  return rootLogger.child({ component, });
}

export function webTraceId (headers?: Headers): string {
  return resolveTraceId(headers?.get(TRACE_HEADER));
}

export function logWebTrace (
  fields: WebTraceFields,
  message: string,
): void {
  const { component, outcome, traceId: rawTraceId, ...rest } = fields;
  const traceId = resolveTraceId(validBrowserToken(rawTraceId));
  writeTrace(
    webLogger(component),
    {
      ...rest,
      component: component ?? "runtime",
      durationMs: Math.max(0, fields.durationMs),
      event: fields.event,
      outcome: outcome ?? "success",
      service: "web",
      traceId,
    },
    message,
  );
}

export function logWebError (
  fields: WebErrorFields,
  error: unknown,
  message: string,
): void {
  const { component, traceId: rawTraceId, ...rest } = fields;
  const traceId = resolveTraceId(validBrowserToken(rawTraceId));
  writeError(
    webLogger(component),
    {
      ...rest,
      component: component ?? "runtime",
      durationMs: Math.max(0, fields.durationMs),
      event: fields.event,
      service: "web",
      traceId,
    },
    error,
    message,
  );
}

/** A handled failure the page degrades around: logged once at `warn` where it is handled. */
export function logWebWarn (
  fields: WebErrorFields,
  error: unknown,
  message: string,
): void {
  const { component, traceId: rawTraceId, ...rest } = fields;
  const traceId = resolveTraceId(validBrowserToken(rawTraceId));
  writeWarn(
    webLogger(component),
    {
      ...rest,
      component: component ?? "runtime",
      durationMs: Math.max(0, fields.durationMs),
      error: serializeLogError(error),
      event: fields.event,
      service: "web",
      traceId,
    },
    message,
  );
}

export { safePath };
