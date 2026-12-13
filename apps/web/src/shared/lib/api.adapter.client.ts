"use client";

import type { ContractRouterClient } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { createORPCClient, ORPCError } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { browserApiContract } from "@repo/contracts/api/client";
import { safePath } from "@repo/observability";

import { browserApiFailureLevel } from "./_api-failure-level.util";
import { clientEnv } from "./_env.constants.client";
import {
  browserTraceId,
  logBrowserFailure,
  logBrowserTrace,
} from "./logging.service.client";
import { announceSignedOut } from "./signed-out.util";

const link = new OpenAPILink(browserApiContract, {
  fetch: async (request, init, _options, path) => {
    const traceId = browserTraceId(request.headers);
    const startedAt = Date.now();
    const operation = path.join(".").slice(0, 256);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-trace-id", traceId);
    try {
      const response = await globalThis.fetch(request, {
        ...init,
        credentials: "include",
        headers: requestHeaders,
      });
      const durationMs = Math.max(0, Date.now() - startedAt);
      const fields = {
        component: "browser-api",
        durationMs,
        event: "web.api",
        method: request.method,
        operation,
        path: safePath(new URL(request.url).pathname),
        status: response.status,
        traceId,
      };

      if (response.status >= 500) {
        logBrowserFailure(
          browserApiFailureLevel(response.status),
          {
            component: fields.component,
            event: fields.event,
            operation,
            status: response.status,
            traceId,
          },
          new Error(`API request returned HTTP ${response.status}.`),
          "Browser API request failed",
        );
      } else {
        logBrowserTrace(
          {
            ...fields,
            outcome: response.ok ? "success" : "error",
          },
          "Browser API request completed",
        );
      }

      // `auth.me` answers 401 for every signed-out visitor; any other 401 means the session ended (for example in another tab).
      if (response.status === 401 && operation !== "auth.me") {
        announceSignedOut();
      }

      return response;
    } catch (error) {
      logBrowserFailure(
        browserApiFailureLevel(0),
        {
          component: "browser-api",
          event: "web.api",
          operation,
          status: 0,
          traceId,
        },
        error,
        "Browser API request failed",
      );
      throw error;
    }
  },
  url: clientEnv.apiUrl,
});

export const browserApi = createORPCClient<ContractRouterClient<ApiContract>>(link);

export function readableApiError(error: unknown): string {
  if (error instanceof ORPCError && error.defined) return error.message;

  return "ارتباط با سرویس فروشگاه برقرار نشد.";
}
