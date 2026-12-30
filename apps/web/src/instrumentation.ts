import type { Instrumentation } from "next";

import {
  configureServiceLogger,
  resolveTraceId,
  safePath,
  TRACE_HEADER,
} from "@repo/observability";

type OnRequestError = Instrumentation.onRequestError;

export async function register (): Promise<void> {
  configureServiceLogger("web");
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startWarmUp } = await import("@/modules/warm-up/server");

  startWarmUp();
}

export const onRequestError: OnRequestError = async (
  error,
  request,
  context,
) => {
  const { logWebError } = await import("@/shared/lib/server");
  const rawHeader = request.headers[TRACE_HEADER];
  const rawTraceId = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  logWebError(
    {
      component: "request",
      durationMs: 0,
      event: "web.request.error",
      method: request.method,
      path: safePath(request.path),
      renderSource: context.renderSource,
      revalidateReason: context.revalidateReason,
      routePath: safePath(context.routePath),
      routeType: context.routeType,
      traceId: resolveTraceId(
        typeof rawTraceId === "string" ? rawTraceId : undefined
      ),
    },
    error,
    "Next request failed",
  );
};
