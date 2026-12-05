import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs, type LogCapture } from "@repo/observability/testing";
import { mock } from "bun:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { signSession } from "./lib/session";
import { LEGACY_SESSION_COOKIE, SESSION_COOKIE } from "./lib/session-cookies";

type CmsCall = { input: unknown; operation: string };
type CmsStub = (input: unknown) => Promise<unknown>;

const cmsCalls: CmsCall[] = [];
const cmsStubs = new Map<string, CmsStub>();

/** The CMS is the API's outbound boundary: each operation records its input and answers from `cmsStubs`. */
function cmsOperation (operation: string) {
  return async (input: unknown) => {
    cmsCalls.push({ input, operation, });
    const stub = cmsStubs.get(operation);

    if (!stub) throw new Error(`No CMS stub for ${operation}`);

    return stub(input);
  };
}

mock.module(
  "./lib/cms", () => ({
    cms: {
      operations: {
        auth: { revokeSessions: cmsOperation("auth.revokeSessions"), },
        carts: { get: cmsOperation("carts.get"), },
        customers: { getSessionProfile: cmsOperation("customers.getSessionProfile"), },
        notifications: { unreadCount: cmsOperation("notifications.unreadCount"), },
        orders: { getForCustomer: cmsOperation("orders.getForCustomer"), },
      },
    },
  })
);

const { rpcHandler, } = await import("./rpc");

const customer = {
  displayName: null,
  phone: "+989120000000",
  profileComplete: true,
  sessionVersion: 3,
  userId: 7,
};
const sessionCookie = `${SESSION_COOKIE}=${signSession(customer)}`;

let logs: LogCapture;

beforeEach(() => {
  cmsCalls.length = 0;
  cmsStubs.clear();
  logs = captureLogs("api");
});

function cmsUnauthorized () {
  return new CMSOperationError({
    code: "UNAUTHORIZED",
    defined: true,
    message: "Session revoked",
    status: 401,
  });
}

async function call (
  method: string,
  path: string,
  options: { body?: unknown; cookie?: string } = {}
): Promise<Response> {
  const headers = new Headers();

  if (options.cookie) headers.set(
    "cookie", options.cookie
  );
  if (options.body !== undefined) headers.set(
    "content-type", "application/json"
  );
  const { response, } = await rpcHandler.handle(
    new Request(
      `http://localhost/rpc${path}`, {
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        headers,
        method,
      }
    ), { context: { clientAddress: "127.0.0.1", }, prefix: "/rpc", }
  );

  assert.ok(response);

  return response;
}

/** Each Set-Cookie as `name Max-Age=n`; the value is never part of a test message. */
function cookieWrites (response: Response): string[] {
  return response.headers.getSetCookie().map((header) => {
    const name = header.slice(
      0, header.indexOf("=")
    );
    const maxAge = /Max-Age=(\d+)/u.exec(header)?.[1];

    return `${name} Max-Age=${maxAge}`;
  });
}

function errorEvents (): unknown[] {
  return logs.records()
    .filter((record) => record.level === "error" || record.level === 50)
    .map((record) => record.event);
}

test(
  "a CMS UNAUTHORIZED behind the authenticated middleware answers 401", async () => {
    cmsStubs.set(
      "notifications.unreadCount", async () => { throw cmsUnauthorized(); }
    );

    const response = await call(
      "GET", "/notifications/unread-count", { cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 401
    );
  }
);

test(
  "a CMS UNAUTHORIZED behind the authenticated middleware clears the session cookies", async () => {
    cmsStubs.set(
      "notifications.unreadCount", async () => { throw cmsUnauthorized(); }
    );

    const response = await call(
      "GET", "/notifications/unread-count", { cookie: sessionCookie, }
    );

    assert.deepEqual(
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
    );
  }
);

test(
  "another CMS failure behind the authenticated middleware keeps the session cookie", async () => {
    cmsStubs.set(
      "notifications.unreadCount", async () => { throw new Error("CMS unavailable"); }
    );

    const response = await call(
      "GET", "/notifications/unread-count", { cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 500
    );
    assert.deepEqual(
      cookieWrites(response), []
    );
  }
);

test(
  "a CMS UNAUTHORIZED behind the cart middleware answers 401 and clears the session cookies", async () => {
    cmsStubs.set(
      "carts.get", async () => { throw cmsUnauthorized(); }
    );

    const response = await call(
      "GET", "/cart", { cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 401
    );
    assert.deepEqual(
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
    );
  }
);

test(
  "the cart of a customer is asked for by customer id only", async () => {
    cmsStubs.set(
      "carts.get", async () => { throw cmsUnauthorized(); }
    );

    await call(
      "GET", "/cart", { cookie: sessionCookie, }
    );

    assert.deepEqual(
      cmsCalls, [{ input: { customerId: 7, }, operation: "carts.get", }]
    );
  }
);

test(
  "sign-out revokes the sessions of the customer", async () => {
    cmsStubs.set(
      "auth.revokeSessions", async () => ({ sessionVersion: 4, })
    );

    await call(
      "POST", "/auth/sign-out", { body: {}, cookie: sessionCookie, }
    );

    assert.deepEqual(
      cmsCalls, [{ input: { customerId: 7, }, operation: "auth.revokeSessions", }]
    );
  }
);

test(
  "sign-out clears the session cookie and its legacy name", async () => {
    cmsStubs.set(
      "auth.revokeSessions", async () => ({ sessionVersion: 4, })
    );

    const response = await call(
      "POST", "/auth/sign-out", { body: {}, cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 200
    );
    assert.deepEqual(
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
    );
  }
);

test(
  "sign-out of an already revoked session clears the cookies and logs nothing", async () => {
    cmsStubs.set(
      "auth.revokeSessions", async () => { throw cmsUnauthorized(); }
    );

    const response = await call(
      "POST", "/auth/sign-out", { body: {}, cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 200
    );
    assert.deepEqual(
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
    );
    assert.deepEqual(
      errorEvents(), []
    );
  }
);

test(
  "sign-out with a failing CMS clears the cookies and logs the failure once", async () => {
    cmsStubs.set(
      "auth.revokeSessions", async () => { throw new Error("CMS unavailable"); }
    );

    const response = await call(
      "POST", "/auth/sign-out", { body: {}, cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 200
    );
    assert.deepEqual(
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
    );
    assert.deepEqual(
      errorEvents(), ["auth.sign_out.revoke"]
    );
  }
);

test(
  "auth.me answers from the CMS session profile, not from the token", async () => {
    cmsStubs.set(
      "customers.getSessionProfile", async () => ({
        displayName: "Sara Ahmadi",
        phone: "+989120000000",
        profileComplete: false,
        userId: 7,
      })
    );

    const response = await call(
      "GET", "/auth/me", { cookie: sessionCookie, }
    );

    assert.deepEqual(
      await response.json(), {
        displayName: "Sara Ahmadi",
        id: 7,
        phone: "+989120000000",
        requiresProfileCompletion: true,
      }
    );
    assert.deepEqual(
      cmsCalls, [{ input: { customerId: 7, }, operation: "customers.getSessionProfile", }]
    );
  }
);

test(
  "a declared CMS NOT_FOUND answers 404", async () => {
    cmsStubs.set(
      "orders.getForCustomer", async () => {
        throw new CMSOperationError({
          code: "NOT_FOUND",
          defined: true,
          message: "Order not found",
          status: 404,
        });
      }
    );

    const response = await call(
      "GET", "/orders/41", { cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 404
    );
  }
);

test(
  "an undeclared CMS error still answers 500", async () => {
    cmsStubs.set(
      "orders.getForCustomer", async () => {
        throw new CMSOperationError({
          code: "INTERNAL_SERVER_ERROR",
          defined: false,
          message: "Unexpected",
          status: 500,
        });
      }
    );

    const response = await call(
      "GET", "/orders/41", { cookie: sessionCookie, }
    );

    assert.equal(
      response.status, 500
    );
  }
);
