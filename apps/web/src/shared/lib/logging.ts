import {
  createServiceLogger,
  resolveTraceId,
  safeLogFields,
  safePath,
  TRACE_HEADER,
  writeError,
  writeTrace,
} from "@repo/observability";

import type { NexloadLogger } from "@repo/observability";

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

export function webLogger (component = "runtime"): NexloadLogger {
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

export function logBrowserTrace (
  fields: WebTraceFields,
  message: string,
): void {
  logWebTrace(fields, message);
}

export function logBrowserError (
  fields: WebErrorFields & {
    digest?: string
  },
  error: unknown,
  message: string,
): void {
  try {
    const { component, digest, traceId: rawTraceId, ...rest } = fields;
    const safeDigest = validBrowserToken(digest);
    const traceId = resolveTraceId(validBrowserToken(rawTraceId));
    const componentName = typeof component === "string" ? component : "browser";
    const durationMs = typeof fields.durationMs === "number" ? fields.durationMs : 0;
    const event = typeof fields.event === "string" ? fields.event : "web.client.error";
    const safeError = error instanceof Error
      ? {
          name: validBrowserToken(error.name) ?? "ClientError",
          message: "Client error",
        }
      : { message: "Client error", name: "ClientError", };
    const safeFields = safeLogFields({
      ...rest,
      ...(safeDigest ? { digest: safeDigest, } : {}),
      component: componentName,
      durationMs: Math.max(0, durationMs),
      event,
      service: "web",
      traceId,
    });
    webLogger(componentName).error(
      {
        ...safeFields,
        error: safeError,
      },
      message,
    );
  } catch {
    // Browser logging must never change the user-visible error path.
  }
}

export { safePath };
