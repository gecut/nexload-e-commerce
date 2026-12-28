import assert from "node:assert/strict";

import { mock } from "bun:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { SESSION_COOKIE } from "../src/shared/lib/session-cookie.util";
import { signSession } from "../src/shared/lib/session.util";

type CmsStub = (input: unknown) => Promise<unknown>;

export type CmsHarness = {
  calls: { input: unknown; operation: string }[]
  reset: () => void
  stub: (operation: string, answer: CmsStub) => void
};

/**
 * Replaces the CMS client, the API's outbound boundary: each named operation (`domain.name`) records its input and
 * answers from its stub. Call it before the router is imported.
 */
export function mockCms (...operations: string[]): CmsHarness {
  const calls: CmsHarness["calls"] = [];
  const stubs = new Map<string, CmsStub>();
  const tree: Record<string, Record<string, CmsStub>> = {};

  for (const operation of operations) {
    const [domain = "", name = ""] = operation.split(".");

    (tree[domain] ??= {})[name] = async (input) => {
      calls.push({ input, operation, });
      const answer = stubs.get(operation);

      if (!answer) throw new Error(`No CMS stub for ${operation}`);

      return answer(input);
    };
  }
  // A factory that is not async takes effect at once.
  void mock.module("../src/shared/lib/cms.adapter", () => ({ cms: { operations: tree, }, }));

  return {
    calls,
    reset: () => {
      calls.length = 0;
      stubs.clear();
    },
    stub: (operation, answer) => { stubs.set(operation, answer); },
  };
}

/** A declared CMS error, as the operations client throws it. */
export function cmsError (code: string, status: number, data?: unknown) {
  return new CMSOperationError({ code, data, defined: true, message: `CMS ${code}`, status, });
}

/** Rate-limit counters live for the whole test process, so each test that counts takes its own customer. */
export function cookieFor (userId: number): string {
  return `${SESSION_COOKIE}=${signSession({
    displayName: "Sara Ahmadi",
    phone: "+989120000000",
    profileComplete: true,
    sessionVersion: 3,
    userId,
  })}`;
}

let requestCount = 0;

/** A new address for each request, so that only a test that names an address meets a limit per address. */
function nextAddress (): string {
  requestCount += 1;

  return `10.200.${Math.floor(requestCount / 256)}.${requestCount % 256}`;
}

type SendInit = { body?: RequestInit["body"]; clientAddress?: string; cookie?: string; json?: unknown };

/** Sends one request through the real handler: routing, input checks, middleware and error mapping included. */
export async function send (method: string, path: string, init: SendInit = {}): Promise<Response> {
  const { rpcHandler, } = await import("../src/routes/rpc");
  const headers = new Headers();

  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.json !== undefined) headers.set("content-type", "application/json");
  const { response, } = await rpcHandler.handle(
    new Request(
      `http://localhost/rpc${path}`, {
        body: init.json === undefined ? init.body : JSON.stringify(init.json),
        headers,
        method,
      }
    ), { context: { clientAddress: init.clientAddress ?? nextAddress(), }, prefix: "/rpc", }
  );

  assert.ok(response);

  return response;
}

export async function errorBody (response: Response): Promise<{ code: string; data?: unknown; message: string }> {
  return await response.json() as { code: string; data?: unknown; message: string };
}

/** The value of the session cookie an answer writes: null when it writes none, "" when it clears it. */
export function writtenSession (response: Response): string | null {
  const header = response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));

  return header === undefined ? null : decodeURIComponent(header.slice(SESSION_COOKIE.length + 1).split(";")[0] ?? "");
}
