"use client";

import type { ContractRouterClient } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { createORPCClient, ORPCError } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { browserApiContract } from "@repo/contracts/api/client";

import {
  logBrowserError,
  logBrowserTrace,
  safePath,
  webTraceId,
} from "@/shared/lib/logging";

const link = new OpenAPILink(browserApiContract, {
  fetch: async (request, init, _options, path) => {
    const traceId = webTraceId(request.headers);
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
        logBrowserError(
          fields,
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

      return response;
    } catch (error) {
      logBrowserError(
        {
          component: "browser-api",
          durationMs: Math.max(0, Date.now() - startedAt),
          event: "web.api",
          method: request.method,
          operation,
          path: safePath(new URL(request.url).pathname),
          traceId,
        },
        error,
        "Browser API request failed",
      );
      throw error;
    }
  },
  url: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3002/rpc",
});

export const api = createORPCClient<ContractRouterClient<ApiContract>>(link);

export function readableApiError(error: unknown): string {
  if (error instanceof ORPCError && error.defined) return error.message;

  return "ارتباط با سرویس فروشگاه برقرار نشد.";
}
