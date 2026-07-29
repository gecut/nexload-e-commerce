"use client";

import { createORPCClient } from "@orpc/client";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { browserApiContract } from "@repo/contracts/api/client";

import type { ContractRouterClient } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

const link = new OpenAPILink(browserApiContract, {
  fetch: (request, init) => fetch(request, {
    ...init,
    credentials: "include",
  }),
  url: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3002/rpc",
});

export const api = createORPCClient<ContractRouterClient<ApiContract>>(link);

export function readableApiError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "ارتباط با سرویس فروشگاه برقرار نشد.";
}
