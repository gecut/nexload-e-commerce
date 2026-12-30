import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { isProcedure } from "@orpc/server";
import { captureLogs, type LogCapture } from "@repo/observability/testing";
import { mock } from "bun:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";
import { SmsError } from "@nexload-sdk/sms";

import { apiEnv } from "../shared/lib/env.constants";
import { LEGACY_SESSION_COOKIE, SESSION_COOKIE } from "../shared/lib/session-cookie.util";
import { signSession } from "../shared/lib/session.util";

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

type SendNowInput = { template: string; to: string; tokens: Record<string, string> };

const sendNowCalls: SendNowInput[] = [];
let sendNowImpl: (input: SendNowInput) => Promise<unknown> = async () => ({});

/** The SMS server is the API's outbound boundary for the login code: it records its input and answers from `sendNowImpl`. */
mock.module(
  "../modules/sms", () => ({
    smsServer: {
      sendNow: async (input: SendNowInput) => {
        sendNowCalls.push(input);

        return sendNowImpl(input);
      },
    },
  })
);

mock.module(
  "../shared/lib/cms.adapter", () => ({
    cms: {
      operations: {
        auth: {
          authenticatePassword: cmsOperation("auth.authenticatePassword"),
          cancelChallenge: cmsOperation("auth.cancelChallenge"),
          requestOtp: cmsOperation("auth.requestOtp"),
          revokeSessions: cmsOperation("auth.revokeSessions"),
          verifyOtp: cmsOperation("auth.verifyOtp"),
        },
        carts: { get: cmsOperation("carts.get"), },
        customers: { getSessionProfile: cmsOperation("customers.getSessionProfile"), },
        inquiries: {
          submitContact: cmsOperation("inquiries.submitContact"),
          submitSupplierApplication: cmsOperation("inquiries.submitSupplierApplication"),
        },
        notifications: { unreadCount: cmsOperation("notifications.unreadCount"), },
        orders: { getForCustomer: cmsOperation("orders.getForCustomer"), },
      },
    },
  })
);

const { apiRouter, rpcHandler, } = await import("./rpc");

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
  sendNowCalls.length = 0;
  sendNowImpl = async () => ({});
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
  options: { body?: unknown; clientAddress?: string; cookie?: string } = {}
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
    ), { context: { clientAddress: options.clientAddress ?? "127.0.0.1", }, prefix: "/rpc", }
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

/** The dotted path of every procedure in the router tree, sorted. */
function procedurePaths (router: object, prefix: string[] = []): string[] {
  return Object.entries(router).flatMap(([key, value]) => {
    const path = [...prefix, key];

    if (isProcedure(value)) return [path.join(".")];

    return typeof value === "object" && value !== null ? procedurePaths(value, path) : [];
  }).sort();
}

test(
  "root router exposes the same procedure paths", () => {
    assert.deepEqual(procedurePaths(apiRouter), [
      "auth.changePassword",
      "auth.confirmPhoneChange",
      "auth.loginWithPassword",
      "auth.me",
      "auth.requestIdentityCode",
      "auth.requestOtp",
      "auth.requestPasswordReset",
      "auth.requestPhoneChange",
      "auth.resetPassword",
      "auth.signOut",
      "auth.verifyOtp",
      "cart.clear",
      "cart.get",
      "cart.quote",
      "cart.removeItem",
      "cart.setItem",
      "catalog.detail",
      "catalog.listing",
      "checkout.placeOrder",
      "checkout.preview",
      "content.getArticle",
      "content.listArticles",
      "customers.completeProfile",
      "customers.createAddress",
      "customers.listAddresses",
      "customers.removeAddress",
      "customers.setDefaultAddress",
      "customers.updateAddress",
      "customers.updateProfile",
      "inquiries.submitContact",
      "inquiries.submitSupplierApplication",
      "notifications.list",
      "notifications.markAllRead",
      "notifications.markRead",
      "notifications.unreadCount",
      "orders.cancel",
      "orders.detail",
      "orders.list",
      "orders.receipt",
      "orders.submitRefundDestination",
      "payments.createAttempt",
      "returns.create",
      "returns.options",
      "reviews.list",
      "reviews.submit",
      "stockAlerts.create",
      "stockAlerts.list",
      "stockAlerts.remove",
      "wishlist.add",
      "wishlist.list",
      "wishlist.remove",
    ]);
  }
);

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
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${SESSION_COOKIE}_set Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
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
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${SESSION_COOKIE}_set Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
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
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${SESSION_COOKIE}_set Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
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
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${SESSION_COOKIE}_set Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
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
      cookieWrites(response), [`${SESSION_COOKIE} Max-Age=0`, `${SESSION_COOKIE}_set Max-Age=0`, `${LEGACY_SESSION_COOKIE} Max-Age=0`]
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
        hasPassword: false,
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
        hasPassword: false,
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

function cmsRefusal (
  code: string, status: number
) {
  return async () => {
    throw new CMSOperationError({ code, defined: true, message: "Refused", status, });
  };
}

const orderDetail = () => call(
  "GET", "/orders/41", { cookie: sessionCookie, }
);

/** Every way a procedure ends without a result: what the client gets, and the one record it leaves. */
const failures: {
  level: string
  name: string
  reason?: string
  send: () => Promise<Response>
  status: number
  stub?: CmsStub
}[] = [
  { level: "warn", name: "a refusal of the CMS", reason: "CONFLICT", send: orderDetail, status: 409, stub: cmsRefusal("CONFLICT", 409), },
  { level: "warn", name: "a changed price", reason: "PRICE_CHANGED", send: orderDetail, status: 409, stub: cmsRefusal("PRICE_CHANGED", 409), },
  { level: "warn", name: "a wrong code", reason: "WRONG_CODE", send: orderDetail, status: 400, stub: cmsRefusal("WRONG_CODE", 400), },
  { level: "warn", name: "a visitor without a session", reason: "UNAUTHORIZED", send: () => call("GET", "/auth/me"), status: 401, },
  { level: "debug", name: "input that the CMS cannot use", reason: "BAD_REQUEST", send: orderDetail, status: 400, stub: cmsRefusal("BAD_REQUEST", 400), },
  {
    level: "debug",
    name: "input that breaks the contract",
    reason: "BAD_REQUEST",
    send: () => call("POST", "/auth/otp/request", { body: { phone: 7, }, }),
    status: 400,
  },
  { level: "error", name: "a CMS code that the API does not know", send: orderDetail, status: 500, stub: cmsRefusal("SOMETHING_NEW", 409), },
  { level: "error", name: "a CMS that does not answer", send: orderDetail, status: 500, stub: async () => { throw new Error("CMS unavailable"); }, },
];

for (const { level, name, reason, send, status, stub, } of failures) {
  test(
    `${name} is logged once, at ${level}`, async () => {
      logs = captureLogs("api", "debug");
      if (stub) cmsStubs.set("orders.getForCustomer", stub);

      const response = await send();
      const [record, ...rest] = logs.records().filter(({ event, }) => event === "api.procedure");

      assert.equal(response.status, status);
      assert.equal(rest.length, 0);
      assert.ok(record);
      assert.equal(record.level, level);
      assert.equal(record.reason, reason);
      // A refusal carries its code and no stack; a failure carries the error.
      assert.equal(record.status, reason ? status : undefined);
      assert.equal("error" in record, !reason);
    }
  );
}

const LOGIN_CODE = "482913";
const otpAnswer = async () => ({
  challengeToken: "challenge",
  expiresAt: "2026-12-06T10:00:00.000Z",
  send: { code: LOGIN_CODE, },
});
const inquiryAnswer = async () => ({ inquiryId: 1, received: true, });

/** Distinct valid mobiles, so only the per-client bucket can stop the run. */
function mobile (index: number): string {
  return `0912${String(index).padStart(
    7, "0"
  )}`;
}

/** "ok" for a success, else the declared error code of the answer. */
async function outcomesFor (
  count: number, send: (index: number) => Promise<Response>
): Promise<string[]> {
  const outcomes: string[] = [];

  for (let index = 0; index < count; index += 1) {
    const response = await send(index);

    outcomes.push(response.ok ? "ok" : ((await response.json()) as { code: string }).code);
  }

  return outcomes;
}

test(
  "OTP requests that rotate phones from one client stop at 20 per 10 minutes", async () => {
    cmsStubs.set(
      "auth.requestOtp", otpAnswer
    );

    const outcomes = await outcomesFor(
      21, (index) => call(
        "POST", "/auth/otp/request", { body: { phone: mobile(index), }, clientAddress: "10.0.0.1", }
      )
    );

    assert.deepEqual(
      outcomes.slice(19), ["ok", "RATE_LIMITED"]
    );
  }
);

test(
  "OTP requests for two spellings of one phone share one bucket", async () => {
    cmsStubs.set(
      "auth.requestOtp", otpAnswer
    );
    const spellings = ["09123334444", "+989123334444", "9123334444", "۰۹۱۲۳۳۳۴۴۴۴", "09123334444", "+989123334444"];

    const outcomes = await outcomesFor(
      spellings.length, (index) => call(
        "POST", "/auth/otp/request", { body: { phone: spellings[index], }, clientAddress: "10.0.0.2", }
      )
    );

    assert.deepEqual(
      outcomes, ["ok", "ok", "ok", "ok", "ok", "RATE_LIMITED"]
    );
  }
);

test(
  "password-reset requests that rotate phones from one client stop at 10 per 10 minutes", async () => {
    cmsStubs.set(
      "auth.requestOtp", otpAnswer
    );

    const outcomes = await outcomesFor(
      11, (index) => call(
        "POST", "/auth/password/reset/request", { body: { phone: mobile(index), }, clientAddress: "10.0.0.3", }
      )
    );

    assert.deepEqual(
      outcomes.slice(9), ["ok", "RATE_LIMITED"]
    );
  }
);

test(
  "contact inquiries that rotate phones from one client stop at 10 per hour", async () => {
    cmsStubs.set(
      "inquiries.submitContact", inquiryAnswer
    );

    const outcomes = await outcomesFor(
      11, (index) => call(
        "POST", "/inquiries/contact", {
          body: { fullName: "Sara Ahmadi", message: "Hello there", phone: mobile(index), subject: "Order", },
          clientAddress: "10.0.0.4",
        }
      )
    );

    assert.deepEqual(
      outcomes.slice(9), ["ok", "RATE_LIMITED"]
    );
  }
);

test(
  "contact inquiries for two spellings of one phone share one bucket", async () => {
    cmsStubs.set(
      "inquiries.submitContact", inquiryAnswer
    );
    const spellings = ["09125556666", "+989125556666", "9125556666", "09125556666", "+989125556666", "9125556666"];

    const outcomes = await outcomesFor(
      spellings.length, (index) => call(
        "POST", "/inquiries/contact", {
          body: { fullName: "Sara Ahmadi", message: "Hello there", phone: spellings[index], subject: "Order", },
          clientAddress: "10.0.0.5",
        }
      )
    );

    assert.deepEqual(
      outcomes, ["ok", "ok", "ok", "ok", "ok", "RATE_LIMITED"]
    );
  }
);

test(
  "supplier applications that rotate phones from one client stop at 5 per day", async () => {
    cmsStubs.set(
      "inquiries.submitSupplierApplication", inquiryAnswer
    );

    const outcomes = await outcomesFor(
      6, (index) => call(
        "POST", "/inquiries/supplier", {
          body: {
            businessName: "Kolah Co",
            city: "Tehran",
            fullName: "Sara Ahmadi",
            message: "Hello there",
            phone: mobile(index),
            productCategories: "Hats",
          },
          clientAddress: "10.0.0.6",
        }
      )
    );

    assert.deepEqual(
      outcomes.slice(4), ["ok", "RATE_LIMITED"]
    );
  }
);

/** The CMS refuses every guess, so only the API's own bucket can turn an answer into RATE_LIMITED. */
const refusedGuess = async () => { throw cmsUnauthorized(); };

test(
  "password logins that rotate phones from one client stop at 30 per 15 minutes", async () => {
    cmsStubs.set(
      "auth.authenticatePassword", refusedGuess
    );

    const outcomes = await outcomesFor(
      31, (index) => call(
        "POST", "/auth/password/login", {
          body: { password: "wrong-password", phone: mobile(index), },
          clientAddress: "10.0.0.7",
        }
      )
    );

    assert.equal(outcomes.slice(0, 30).includes("RATE_LIMITED"), false);
    assert.equal(outcomes[30], "RATE_LIMITED");
    assert.equal(cmsCalls.length, 30);
  }
);

test(
  "password-reset verifications that rotate phones from one client stop at 20 per 15 minutes", async () => {
    cmsStubs.set(
      "auth.verifyOtp", refusedGuess
    );

    const outcomes = await outcomesFor(
      21, (index) => call(
        "POST", "/auth/password/reset", {
          body: { challengeToken: "challenge", code: "123456", password: "a-new-password", phone: mobile(index), },
          clientAddress: "10.0.0.8",
        }
      )
    );

    assert.equal(outcomes.slice(0, 20).includes("RATE_LIMITED"), false);
    assert.equal(outcomes[20], "RATE_LIMITED");
    assert.equal(cmsCalls.length, 20);
  }
);

/** Both routes send the login code the CMS `auth.requestOtp` operation returns. */
const otpRoutePaths = ["/auth/otp/request", "/auth/password/reset/request"] as const;

for (const path of otpRoutePaths) {
  async function requestCode (clientAddress: string, send: { code: string } | null = { code: LOGIN_CODE, }) {
    cmsStubs.set(
      "auth.requestOtp", async () => ({ challengeToken: "challenge-1", expiresAt: "2026-12-06T10:00:00.000Z", send, })
    );
    cmsStubs.set(
      "auth.cancelChallenge", async () => ({ cancelled: true, })
    );

    return call(
      "POST", path, { body: { phone: "09123334444", }, clientAddress, }
    );
  }

  const cancelCalls = () => cmsCalls.filter((entry) => entry.operation === "auth.cancelChallenge");

  test(
    `${path}: a sent login code answers 200 without the code`, async () => {
      const response = await requestCode("10.1.0.1");
      const text = await response.text();

      assert.equal(response.status, 200);
      assert.deepEqual(sendNowCalls, [{ template: "otp", to: "09123334444", tokens: { token: LOGIN_CODE, }, }]);
      assert.deepEqual(Object.keys(JSON.parse(text) as object).sort(), ["challengeToken", "expiresAt"]);
      assert.equal(text.includes(LOGIN_CODE), false);
      assert.equal(cancelCalls().length, 0);
    }
  );

  test(
    `${path}: a provider failure cancels the challenge and answers SMS_DELIVERY_FAILED without the code in any log`, async () => {
      sendNowImpl = async () => {
        throw new SmsError("PROVIDER_ERROR", { template: "otp", });
      };
      const response = await requestCode("10.1.0.2");
      const body = await response.text();

      assert.equal(response.status, 503);
      assert.equal((JSON.parse(body) as { code: string }).code, "SMS_DELIVERY_FAILED");
      assert.deepEqual(cancelCalls(), [{ input: { challengeToken: "challenge-1", }, operation: "auth.cancelChallenge", }]);
      assert.ok(errorEvents().includes("auth.login_code.send_failed"));
      assert.equal(body.includes(LOGIN_CODE), false);
      assert.equal(JSON.stringify(logs.records()).includes(LOGIN_CODE), false);
    }
  );

  test(
    `${path}: a missing send (test OTP mode) never calls sendNow`, async () => {
      const response = await requestCode("10.1.0.3", null);

      assert.equal(response.status, 200);
      assert.equal(sendNowCalls.length, 0);
      assert.equal(cancelCalls().length, 0);
    }
  );

  test(
    `${path}: no active provider outside production answers 200 with a warn log`, async () => {
      sendNowImpl = async () => {
        throw new SmsError("NO_ACTIVE_PROVIDER");
      };
      const response = await requestCode("10.1.0.4");

      assert.equal(response.status, 200);
      assert.equal(cancelCalls().length, 0);
      assert.ok(logs.records().some((record) => record.event === "auth.login_code.skipped" && (record.level === "warn" || record.level === 40)));
      assert.equal(JSON.stringify(logs.records()).includes(LOGIN_CODE), false);
    }
  );

  test(
    `${path}: no active provider in production cancels the challenge and answers SMS_DELIVERY_FAILED`, async () => {
      const original = apiEnv.nodeEnv;

      apiEnv.nodeEnv = "production";
      try {
        sendNowImpl = async () => {
          throw new SmsError("NO_ACTIVE_PROVIDER");
        };
        const response = await requestCode("10.1.0.5");

        assert.equal(response.status, 503);
        assert.equal(((await response.json()) as { code: string }).code, "SMS_DELIVERY_FAILED");
        assert.equal(cancelCalls().length, 1);
      } finally {
        apiEnv.nodeEnv = original;
      }
    }
  );
}

test(
  "a browser may keep the answer to its preflight for two hours", async () => {
    const [origin] = apiEnv.allowedOrigins;

    assert.ok(origin);
    const { response, } = await rpcHandler.handle(
      new Request(
        "http://localhost/rpc/cart/items", {
          headers: { "access-control-request-method": "PUT", origin, },
          method: "OPTIONS",
        }
      ), { context: { clientAddress: "127.0.0.1", }, prefix: "/rpc", }
    );

    assert.ok(response);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.equal(response.headers.get("access-control-max-age"), "7200");
  }
);
