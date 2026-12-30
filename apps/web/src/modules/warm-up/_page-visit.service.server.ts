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
 * the new render; the request after that sees the result. Throws when the page did not become fresh.
 */
async function visitUntilFresh(address: string): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const response = await requestOwnPage(address);

    // Read to its end: a render that nobody reads may stop before it is stored.
    await response.arrayBuffer();
    if (response.status >= 500) throw new Error(`The page answered ${response.status}`);
    if (response.headers.get("x-nextjs-cache") !== "STALE") return;
    await pause(pauseMs * attempt);
  }
  throw new Error(`The page is still old after ${attempts} visits`);
}

export type VisitFailures = { addresses: string[]; count: number; error: unknown };

const namedFailures = 5;

/** Visits addresses until `next` has no more, some at a time. One page that fails never stops the others. */
export async function visitAll(next: () => string | undefined, parallel: number): Promise<VisitFailures> {
  const failures: VisitFailures = { addresses: [], count: 0, error: null };

  await Promise.all(Array.from({ length: parallel }, async () => {
    for (let address = next(); address !== undefined; address = next()) {
      try {
        await visitUntilFresh(address);
      } catch (error) {
        // Reported once by the caller, after the last page.
        failures.count += 1;
        failures.error ??= error;
        if (failures.addresses.length < namedFailures) failures.addresses.push(address);
      }
    }
  }));

  return failures;
}
