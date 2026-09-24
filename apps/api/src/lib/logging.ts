import { AsyncLocalStorage } from "node:async_hooks";

import {
  attachTraceHeader,
  createServiceLogger,
  resolveTraceId,
  safePath,
  TRACE_HEADER,
  writeError,
  writeTrace
} from "@repo/observability";

import type { NexloadLogger } from "@repo/observability";

const rootLogger = createServiceLogger(
  "api", "runtime"
);
const requestStorage = new AsyncLocalStorage<{
  logger: NexloadLogger
  traceId: string
}>();

type ApiTraceFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
  outcome?: "error" | "success"
};

type ApiErrorFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
};

function durationSince (startedAt: number): number {
  return Math.max(
    0, Date.now() - startedAt
  );
}

export function currentTraceId (): string | undefined {
  return requestStorage.getStore()?.traceId;
}

export function currentLogger (component = "runtime"): NexloadLogger {
  const state = requestStorage.getStore();
  return (state?.logger ?? rootLogger).child({ component, });
}

export function traceIdFromHeaders (headers: Headers): string {
  return resolveTraceId(headers.get(TRACE_HEADER));
}

export async function withApiRequestLogging (
  request: Request,
  handler: () => Promise<Response>,
  options: { logSuccess?: boolean } = {}
): Promise<Response> {
  const traceId = traceIdFromHeaders(request.headers);
  const requestLogger = rootLogger.child({ traceId, });
  const startedAt = Date.now();
  return requestStorage.run(
    { logger: requestLogger, traceId, }, async () => {
      try {
        const response = await handler();
        const fields = {
          component: "http",
          durationMs: durationSince(startedAt),
          event: "api.request",
          method: request.method,
          path: safePath(new URL(request.url).pathname),
          service: "api",
          status: response.status,
          traceId,
        };
        if (response.status >= 500) {
          const responseError = new Error(`API request returned HTTP ${response.status}.`);
          Object.assign(
            responseError, { status: response.status, }
          );
          writeError(
            requestLogger, fields, responseError, "API request returned an error"
          );
        } else if (options.logSuccess !== false) {
          writeTrace(
            requestLogger, {
              ...fields,
              outcome: response.status >= 400 ? "error" : "success",
            }, "API request completed"
          );
        }
        const headers = new Headers(response.headers);
        const cookies = response.headers.getSetCookie();
        if (cookies.length > 0) {
          headers.delete("set-cookie");
          for (const cookie of cookies) headers.append(
            "set-cookie", cookie
          );
        }
        headers.set(
          "Cache-Control", "private, no-store"
        );
        return attachTraceHeader(
          new Response(
            response.body, {
              headers,
              status: response.status,
              statusText: response.statusText,
            }
          ), traceId
        );
      } catch (error) {
        writeError(
          requestLogger, {
            component: "http",
            durationMs: durationSince(startedAt),
            event: "api.request",
            method: request.method,
            path: safePath(new URL(request.url).pathname),
            service: "api",
            traceId,
          }, error, "API request failed"
        );
        return attachTraceHeader(
          new Response(
            "خطای داخلی سرور", {
              headers: { "Cache-Control": "private, no-store", },
              status: 500,
            }
          ), traceId
        );
      }
    }
  );
}

export function logApiTrace (
  fields: ApiTraceFields,
  message: string
): void {
  const state = requestStorage.getStore();
  if (!state) return;
  const { component, outcome, ...rest } = fields;
  writeTrace(
    state.logger, {
      ...rest,
      component: component ?? "runtime",
      outcome: outcome ?? "success",
      service: "api",
      traceId: state.traceId,
    }, message
  );
}

export function logApiError (
  fields: ApiErrorFields,
  error: unknown,
  message: string
): void {
  const state = requestStorage.getStore();
  const { component, ...rest } = fields;
  writeError(
    state?.logger ?? rootLogger, {
      ...rest,
      component: component ?? "runtime",
      service: "api",
      traceId: state?.traceId ?? resolveTraceId(undefined),
    }, error, message
  );
}
