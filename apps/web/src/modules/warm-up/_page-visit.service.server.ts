import "server-only";

import { webEnv } from "@/shared/lib/server";

/** The proxy sends a visitor without a session cookie to the login page before the frame of an account page is read. */
const headers = { cookie: "nexload_sid=warm-up", "user-agent": "storefront-warm-up" };

const attempts = 6;
const pauseMs = 250;
const timeoutMs = 20_000;

export const pause = (ms: number) => new Promise<void>((resolve) => {
  // A pause never keeps a stopping server alive.
  setTimeout(resolve, ms).unref();
});

export function requestOwnPage(address: string): Promise<Response> {
  return fetch(new URL(address, webEnv.ownOrigin), {
    cache: "no-store",
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/**
 * Asks for a page until its stored version is a fresh one. The first request of an old version still gets it and starts
 * the new render; the request after that sees the result. Returns false when the page did not become fresh.
 */
export async function visitUntilFresh(address: string): Promise<boolean> {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const response = await requestOwnPage(address);

    // Read to its end: a render that nobody reads may stop before it is stored.
    await response.arrayBuffer();
    if (response.status >= 500) return false;
    if (response.headers.get("x-nextjs-cache") !== "STALE") return true;
    await pause(pauseMs * attempt);
  }

  return false;
}
