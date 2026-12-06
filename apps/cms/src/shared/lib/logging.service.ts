import type { Logger } from "@repo/observability";

import { AsyncLocalStorage } from "node:async_hooks";

import {
  attachTraceHeader,
  createServiceLogger,
  resolveTraceId,
  safeLogFields,
  safePath,
  TRACE_HEADER,
  writeError,
  writeTrace,
} from "@repo/observability";

const rootLogger = createServiceLogger("cms", "runtime");
const traceStorage = new AsyncLocalStorage<{
  logger: Logger
  traceId: string
}>();

type CmsTraceFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
  outcome?: "error" | "success"
};

type CmsErrorFields = {
  [key: string]: unknown
  component?: string
  durationMs: number
  event: string
};

export function cmsTraceId (headers: Headers | undefined): string {
  return resolveTraceId(headers?.get(TRACE_HEADER));
}

export function currentCmsLogger (component = "runtime"): Logger {
  const state = traceStorage.getStore();

  return (state?.logger ?? rootLogger).child({ component, });
}

export function withCmsTrace<T> (
  traceId: string,
  handler: () => Promise<T>,
): Promise<T> {
  return traceStorage.run({
    logger: rootLogger.child({ traceId, }),
    traceId,
  }, handler);
}

export async function withCmsRequestLogging (
  request: Request,
  handler: () => Promise<Response>,
  options: { logSuccess?: boolean } = {},
): Promise<Response> {
  const traceId = cmsTraceId(request.headers);

  return withCmsTrace(traceId, async () => {
    const startedAt = Date.now();
    const fields = {
      component: "http",
      durationMs: 0,
      event: "cms.request",
      method: request.method,
      path: safeCmsPath(new URL(request.url).pathname),
    };

    try {
      const response = await handler();
      const responseFields = {
        ...fields,
        durationMs: Math.max(0, Date.now() - startedAt),
        status: response.status,
      };

      if (response.status >= 500) {
        const responseError = new Error(
          `CMS HTTP request returned HTTP ${response.status}.`
        );
        Object.assign(responseError, { status: response.status, });
        writeCmsError(
          responseFields,
          responseError,
          "CMS HTTP request returned an error",
        );
      } else if (options.logSuccess !== false) {
        writeCmsTrace(
          {
            ...responseFields,
            outcome: response.ok ? "success" : "error",
          },
          "CMS HTTP request completed",
        );
      }

      return attachTraceHeader(response, traceId);
    } catch (error) {
      writeCmsError(
        {
          ...fields,
          durationMs: Math.max(0, Date.now() - startedAt),
        },
        error,
        "CMS HTTP request failed",
      );
      throw error;
    }
  });
}

type PayloadRouteArgs = { params: Promise<{ slug?: string[] }> };
type PayloadRouteHandler = (request: Request, args: PayloadRouteArgs) => Promise<Response>;

export function instrumentPayloadRoute (handler: PayloadRouteHandler): PayloadRouteHandler {
  return (request, args) => withCmsRequestLogging(
    request,
    () => handler(request, args),
  );
}

export function writeCmsTrace (
  fields: CmsTraceFields,
  message: string,
): void {
  const state = traceStorage.getStore();

  if (!state) return;
  const { component, outcome, ...rest } = fields;
  writeTrace(
    state.logger,
    {
      ...rest,
      component: component ?? "runtime",
      outcome: outcome ?? "success",
      service: "cms",
      traceId: state.traceId,
    },
    message,
  );
}

export type CmsEventFields = {
  [key: string]: boolean | number | string | null
  event: string
};

/**
 * One structured event at a handled point or milestone. Fields go through `safeLogFields`,
 * so only allowlisted keys (IDs, codes, counts) reach the log; the context fields win over
 * the caller's.
 */
export function writeCmsEvent (
  level: "info" | "success" | "warn",
  fields: CmsEventFields,
  message: string,
): void {
  const state = traceStorage.getStore();

  try {
    (state?.logger ?? rootLogger)[level](
      {
        ...safeLogFields(fields),
        component: "runtime",
        service: "cms",
        traceId: state?.traceId ?? resolveTraceId(undefined),
      },
      message,
    );
  } catch {
    // Logging must never alter the request outcome.
  }
}

export function writeCmsError (
  fields: CmsErrorFields,
  error: unknown,
  message: string,
): void {
  const state = traceStorage.getStore();
  const { component, ...rest } = fields;
  writeError(
    state?.logger ?? rootLogger,
    {
      ...rest,
      component: component ?? "runtime",
      service: "cms",
      traceId: state?.traceId ?? resolveTraceId(undefined),
    },
    error,
    message,
  );
}

export function safeCmsPath (raw: string): string {
  return safePath(raw);
}
