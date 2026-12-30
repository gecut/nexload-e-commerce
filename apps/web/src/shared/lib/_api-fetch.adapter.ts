import { unstable_rethrow } from "next/navigation";

import { logWebError, logWebTrace } from "./logging.service.server";

type FetchLike = (request: Request, init?: RequestInit) => Promise<Response>;

type ApiCallFields = {
  component: string;
  durationMs: number;
  event: string;
  operation: string;
  status?: number;
  traceId: string;
};

export type ApiFetchLog = {
  error(fields: ApiCallFields, error: unknown, message: string): void;
  trace(fields: ApiCallFields & { outcome: "error" }, message: string): void;
};

type ApiFetchOptions = {
  fetch?: FetchLike;
  log?: ApiFetchLog;
  timeoutMs: number;
  traceId: string;
};

const webLog: ApiFetchLog = { error: logWebError, trace: logWebTrace };

/**
 * The fetch of the server API link: never caches, aborts after `timeoutMs`, and logs each failed call once.
 * It logs the operation, status and duration only — never the cookies, the body or the session.
 * A 4xx is the API's answer to the caller (an expired session on `auth.me`, a validation error), so it is a trace, not an error.
 */
export function createApiFetch({ fetch = globalThis.fetch, log = webLog, timeoutMs, traceId }: ApiFetchOptions) {
  return async (
    request: Request,
    init: { redirect?: Request["redirect"] },
    _options: unknown,
    path: readonly string[],
    _input: unknown,
  ): Promise<Response> => {
    const startedAt = performance.now();
    const base = { component: "api-transport", operation: path.join("."), traceId };
    let response: Response;

    try {
      response = await fetch(request, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]),
      });
    } catch (error) {
      // Next.js ends a call that a prerender does not wait for. No failure, and a log line would break that prerender.
      unstable_rethrow(error);
      log.error(
        { ...base, durationMs: performance.now() - startedAt, event: "web.api.call.failed" },
        error,
        "API call failed before a response",
      );
      throw error;
    }

    const fields = { ...base, durationMs: performance.now() - startedAt, status: response.status };

    if (response.status >= 500) {
      log.error({ ...fields, event: "web.api.call.failed" }, new Error(`API responded ${response.status}`), "API call failed");
    } else if (response.status >= 400) {
      log.trace({ ...fields, event: "web.api.call.rejected", outcome: "error" }, "API call rejected");
    }

    return response;
  };
}
