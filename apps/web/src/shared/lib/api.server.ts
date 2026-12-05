import type { ContractRouterClient } from "@orpc/contract";

import { createORPCClient } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { type ApiContract, apiContract } from "@repo/contracts/api";
import { cookies, headers } from "next/headers";
import "server-only";

import { createApiFetch } from "./api-fetch";
import { webEnv } from "./env.server";
import { webTraceId } from "./logging";
import { forwardedCookieHeader } from "./session-cookies";
import { upstreamTimeoutMs } from "./upstream-timeout";

/** An API client for the current request: it forwards the session and guest cookies and the trace id, never caches, times out and logs failed calls. */
export async function serverApi(): Promise<ContractRouterClient<ApiContract>> {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const cookie = forwardedCookieHeader(cookieStore.getAll());
  const traceId = webTraceId(requestHeaders);

  const link = new OpenAPILink(apiContract, {
    fetch: createApiFetch({ timeoutMs: upstreamTimeoutMs, traceId }),
    headers: () => ({
      ...(cookie === null ? {} : { cookie }),
      "x-trace-id": traceId,
    }),
    url: webEnv.apiInternalUrl,
  });

  return createORPCClient<ContractRouterClient<ApiContract>>(link);
}
