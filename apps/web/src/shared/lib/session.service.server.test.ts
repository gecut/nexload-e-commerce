import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

type MeResult = { displayName: string | null; id: number; phone: string; requiresProfileCompletion: boolean };

const state: {
  cookies: Array<{ name: string; value: string }>;
  me: () => Promise<MeResult>;
  meCalls: number;
} = {
  cookies: [],
  me: () => Promise.reject(new Error("auth.me not stubbed")),
  meCalls: 0,
};

class RedirectSignal extends Error {
  constructor(readonly location: string) {
    super(`redirect ${location}`);
  }
}

mock.module("server-only", () => ({}));
// Bun module mocks are process-wide, so the real exports stay and only the ones under test change.
const realNextHeaders = await import("next/headers");
const realNextNavigation = await import("next/navigation");

mock.module("next/headers", () => ({
  ...realNextHeaders,
  cookies: () => Promise.resolve({ getAll: () => state.cookies }),
}));
mock.module("next/navigation", () => ({
  ...realNextNavigation,
  redirect: (location: string) => { throw new RedirectSignal(location); },
}));
mock.module("./api.adapter.server", () => ({
  serverApi: () => Promise.resolve({
    auth: {
      me: () => {
        state.meCalls += 1;

        return state.me();
      },
    },
  }),
}));

// React `cache()` only memoizes inside a server request, so every call below reaches the stub.
const { forwardedCookieHeader } = await import("./session-cookie.util");
const { loginRedirect } = await import("./login-redirect.util");
const { getSession, isUnauthorizedError, requireSession } = await import("./session.service.server");

const member: MeResult = { displayName: "مریم", id: 7, phone: "09120000000", requiresProfileCompletion: false };

function reset(cookies: Array<{ name: string; value: string }>, me: () => Promise<MeResult>) {
  state.cookies = cookies;
  state.me = me;
  state.meCalls = 0;
}

test("forwardedCookieHeader keeps only the session and guest cookies", () => {
  assert.equal(
    forwardedCookieHeader([{ name: "x", value: "1" }, { name: "nexload_sid", value: "t" }, { name: "nexload_gid", value: "g" }]),
    "nexload_sid=t; nexload_gid=g",
  );
  assert.equal(
    forwardedCookieHeader([{ name: "nexload_session", value: "s" }, { name: "nexload_guest_session", value: "o" }]),
    "nexload_session=s; nexload_guest_session=o",
  );
});

test("forwardedCookieHeader returns null without a session or guest cookie", () => {
  assert.equal(forwardedCookieHeader([{ name: "x", value: "1" }]), null);
  assert.equal(forwardedCookieHeader([]), null);
});

test("loginRedirect encodes a local return path", () => {
  assert.equal(loginRedirect("/profile/orders?page=2"), "/auth?return=%2Fprofile%2Forders%3Fpage%3D2");
});

test("loginRedirect replaces a foreign or protocol-relative return path with /", () => {
  assert.equal(loginRedirect("//evil.example"), "/auth?return=%2F");
  assert.equal(loginRedirect("https://evil.example"), "/auth?return=%2F");
  assert.equal(loginRedirect("/\\evil.example"), "/auth?return=%2F");
});

test("isUnauthorizedError recognizes only an UNAUTHORIZED oRPC error", () => {
  assert.equal(isUnauthorizedError(new ORPCError("UNAUTHORIZED")), true);
  assert.equal(isUnauthorizedError(new ORPCError("NOT_FOUND")), false);
  assert.equal(isUnauthorizedError(new TypeError("fetch failed")), false);
});

test("getSession makes no API call when only a guest cookie exists", async () => {
  reset([{ name: "nexload_gid", value: "g" }], () => Promise.resolve(member));

  assert.equal(await getSession(), null);
  assert.equal(state.meCalls, 0);
});

test("getSession returns the user of auth.me and null on 401", async () => {
  reset([{ name: "nexload_sid", value: "t" }], () => Promise.resolve(member));
  assert.deepEqual(await getSession(), member);

  reset([{ name: "nexload_session", value: "old" }], () => Promise.reject(new ORPCError("UNAUTHORIZED")));
  assert.equal(await getSession(), null);
  assert.equal(state.meCalls, 1);
});

test("getSession rethrows a failure that is not a 401", async () => {
  reset([{ name: "nexload_sid", value: "t" }], () => Promise.reject(new TypeError("fetch failed")));

  await assert.rejects(getSession(), TypeError);
});

test("requireSession redirects a signed-out visitor to the login page", async () => {
  reset([], () => Promise.resolve(member));

  await assert.rejects(requireSession("/checkout"), { location: "/auth?return=%2Fcheckout" });
});

test("requireSession redirects an incomplete profile to the completion page", async () => {
  reset([{ name: "nexload_sid", value: "t" }], () => Promise.resolve({ ...member, requiresProfileCompletion: true }));

  await assert.rejects(requireSession("/profile"), { location: "/auth/complete-profile?return=%2Fprofile" });
});

test("requireSession returns the signed-in user", async () => {
  reset([{ name: "nexload_sid", value: "t" }], () => Promise.resolve(member));

  assert.deepEqual(await requireSession("/profile"), member);
});
