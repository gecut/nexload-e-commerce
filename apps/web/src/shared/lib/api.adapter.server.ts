import type { ContractRouterClient } from "@orpc/contract";

import { createORPCClient } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { type ApiContract, apiContract } from "@repo/contracts/api";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import "server-only";

import { createApiFetch } from "./_api-fetch.adapter";
import { upstreamTimeoutMs } from "./_upstream-timeout.constants";
import { webEnv } from "./env.constants.server";
import { webTraceId } from "./logging.service.server";
import { forwardedCookieHeader } from "./session-cookie.util";

/** An API client for the current request: it forwards the session and guest cookies and the trace id, never caches, times out and logs failed calls. */
export async function serverApi(): Promise<ContractRouterClient<ApiContract>> {
  // The API answers a visit, never a prefetch: Next.js renders ahead for a link with the cookies of the visitor.
  await connection();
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
