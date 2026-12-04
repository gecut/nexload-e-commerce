import type { ContractRouterClient } from "@orpc/contract";

import { createORPCClient } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { type ApiContract, apiContract } from "@repo/contracts/api";
import { cookies, headers } from "next/headers";
import "server-only";

import { webEnv } from "./env.server";
import { webTraceId } from "./logging";
import { forwardedCookieHeader } from "./session-cookies";

/** An API client for the current request: it forwards the session and guest cookies and the trace id, and never caches. */
export async function serverApi(): Promise<ContractRouterClient<ApiContract>> {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const cookie = forwardedCookieHeader(cookieStore.getAll());
  const traceId = webTraceId(requestHeaders);

  const link = new OpenAPILink(apiContract, {
    fetch: (request, init) => globalThis.fetch(request, { ...init, cache: "no-store" }),
    headers: () => ({
      ...(cookie === null ? {} : { cookie }),
      "x-trace-id": traceId,
    }),
    url: webEnv.apiInternalUrl,
  });

  return createORPCClient<ContractRouterClient<ApiContract>>(link);
}
