import type { Logger } from "@nexload-sdk/logger";

import { resolveTraceId, safeUrlOrigin, TRACE_HEADER } from "../tracing/index";
import { writeError, writeTrace } from "./log-writers.util";

export type CMSLoggingTransportRequest = {
  readonly init: RequestInit
  readonly operation?: {
    readonly name: string
    readonly path: string
  }
  readonly source: "operation" | "payload"
  readonly url: string
};

export type CMSLoggingTransport = (
  request: CMSLoggingTransportRequest
) => Promise<Response>;

export function createCMSLoggingPlugin (options: {
  getTraceId?: () => string | undefined
  logger: Logger
  name: string
}): {
  name: string
  wrapTransport: (next: CMSLoggingTransport) => CMSLoggingTransport
} {
  return {
    name: options.name,
    wrapTransport: (next) => async (request) => {
      const requestHeaders = new Headers(request.init.headers);
      const traceId = resolveTraceId(requestHeaders.get(TRACE_HEADER) ?? options.getTraceId?.());
      requestHeaders.set(
        TRACE_HEADER, traceId
      );
      const startedAt = Date.now();
      const operation = request.operation?.name ?? request.source;
      const origin = safeUrlOrigin(request.url);
      const baseFields = {
        component: "cms-transport",
        durationMs: 0,
        event: "cms.request",
        operation,
        ...(origin ? { origin, } : {}),
        service: options.name,
        source: request.source,
        traceId,
      };

      try {
        const response = await next({
          ...request,
          init: {
            ...request.init,
            headers: requestHeaders,
          },
        });
        const responseFields = {
          ...baseFields,
          durationMs: Math.max(
            0, Date.now() - startedAt
          ),
          status: response.status,
        };
        const requestLogger = options.logger.child({ traceId, });

        if (response.status >= 500) {
          const responseError = new Error(`CMS request returned HTTP ${response.status}.`);
          Object.assign(
            responseError, { status: response.status, }
          );
          writeError(
            requestLogger, responseFields, responseError, "CMS request returned an error"
          );
        } else {
          writeTrace(
            requestLogger, {
              ...responseFields,
              outcome: response.ok ? "success" : "error",
            }, "CMS request completed"
          );
        }

        return response;
      } catch (error) {
        writeError(
          options.logger.child({ traceId, }), {
            ...baseFields,
            durationMs: Math.max(
              0, Date.now() - startedAt
            ),
          }, error, "CMS request failed"
        );
        throw error;
      }
    },
  };
}
