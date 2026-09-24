export const TRACE_HEADER = "x-trace-id";

const MAX_TRACE_ID_LENGTH = 128;
const TRACE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._~-]{7,127}$/u;

export type TraceOutcome = "error" | "success";

export type TraceFields = {
  component: string
  durationMs: number
  event: string
  operation?: string
  outcome: TraceOutcome
  service: string
  traceId: string
};

export function resolveTraceId (raw: string | null | undefined): string {
  if (raw && raw.length <= MAX_TRACE_ID_LENGTH && TRACE_ID_PATTERN.test(raw)) {
    return raw;
  }

  const runtimeCrypto = globalThis.crypto;
  if (runtimeCrypto?.randomUUID) return runtimeCrypto.randomUUID();

  return `${Date.now().toString(36)}-${Math.random().toString(36)
    .slice(
      2, 14
    )}`;
}

export function traceHeaders (traceId: string): Record<string, string> {
  return { [TRACE_HEADER]: resolveTraceId(traceId), };
}

export function attachTraceHeader (
  response: Response, traceId: string
): Response {
  const resolvedTraceId = resolveTraceId(traceId);
  try {
    response.headers.set(
      TRACE_HEADER, resolvedTraceId
    );
    return response;
  } catch {
    try {
      const headers = new Headers(response.headers);
      const getSetCookie = (response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
      const setCookies = getSetCookie?.call(response.headers) ?? [];
      if (setCookies.length > 0) {
        headers.delete("set-cookie");
        for (const cookie of setCookies) headers.append(
          "set-cookie", cookie
        );
      }
      headers.set(
        TRACE_HEADER, resolvedTraceId
      );
      return new Response(
        response.body, {
          headers,
          status: response.status,
          statusText: response.statusText,
        }
      );
    } catch {
      return response;
    }
  }
}

export function safePath (raw: string): string {
  const withoutQuery = raw.split(
    /[?#]/u, 1
  )[0] ?? "/";
  return withoutQuery.slice(
    0, 512
  ) || "/";
}

export function safeUrlOrigin (raw: string): string | undefined {
  try {
    return new URL(raw).origin;
  } catch {
    return undefined;
  }
}
