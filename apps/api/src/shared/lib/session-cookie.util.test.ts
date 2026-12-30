import assert from "node:assert/strict";
import test from "node:test";

import {
  clearCookieHeader,
  hintCookieHeader,
  readGuestId,
  readSessionToken,
  sessionCookieDomainSchema,
  setCookieHeader
} from "./session-cookie.util";

test("the new session cookie wins over the legacy one", () => {
  assert.deepEqual(readSessionToken("nexload_session=old; nexload_sid=new"), { legacy: false, token: "new" });
});
test("a legacy session cookie alone is read and marked legacy", () => {
  assert.deepEqual(readSessionToken("nexload_session=old"), { legacy: true, token: "old" });
});
test("no session cookie reads as null", () => {
  assert.equal(readSessionToken("other=1"), null);
});
test("a missing cookie header reads as no session", () => {
  assert.equal(readSessionToken(null), null);
});
test("the new guest cookie wins over the legacy one", () => {
  assert.deepEqual(readGuestId("nexload_guest_session=old; nexload_gid=new"), { legacy: false, value: "new" });
});
test("a legacy guest cookie alone is read and marked legacy", () => {
  assert.deepEqual(readGuestId("nexload_guest_session=old"), { legacy: true, value: "old" });
});
test("an empty guest cookie reads as no guest", () => {
  assert.equal(readGuestId("nexload_gid="), null);
});
test("a missing cookie header reads as no guest", () => {
  assert.equal(readGuestId(null), null);
});
test("a production session cookie carries the domain and Secure", () => {
  assert.equal(setCookieHeader({ domain: "example.com", name: "nexload_sid", secure: true }, "t", 604_800),
    "nexload_sid=t; Max-Age=604800; Path=/; Domain=example.com; HttpOnly; Secure; SameSite=Lax");
});
test("a local cookie has no domain and no Secure", () => {
  assert.equal(setCookieHeader({ domain: "", name: "nexload_gid", secure: false }, "g", 60),
    "nexload_gid=g; Max-Age=60; Path=/; HttpOnly; SameSite=Lax");
});
test("clearing a cookie sets Max-Age=0 with the same scope", () => {
  assert.equal(clearCookieHeader({ domain: "example.com", name: "nexload_sid", secure: true }),
    "nexload_sid=; Max-Age=0; Path=/; Domain=example.com; HttpOnly; Secure; SameSite=Lax");
});
test("the companion of a cookie is readable by scripts, holds no value of it and lives as long", () => {
  assert.equal(hintCookieHeader({ domain: "example.com", name: "nexload_sid", secure: true }, 604_800),
    "nexload_sid_set=1; Max-Age=604800; Path=/; Domain=example.com; Secure; SameSite=Lax");
});
test("the companion ends with its cookie", () => {
  assert.equal(hintCookieHeader({ domain: "", name: "nexload_gid", secure: false }, 0),
    "nexload_gid_set=; Max-Age=0; Path=/; SameSite=Lax");
});
test("an unset cookie domain is empty", () => {
  assert.equal(sessionCookieDomainSchema.parse(undefined), "");
});
test("a cookie domain is trimmed", () => {
  assert.equal(sessionCookieDomainSchema.parse(" example.com "), "example.com");
});
test("a cookie domain with a scheme is rejected", () => {
  assert.equal(sessionCookieDomainSchema.safeParse("https://example.com").success, false);
});
test("a cookie domain with an attribute injection is rejected", () => {
  assert.equal(sessionCookieDomainSchema.safeParse("a.ir; HttpOnly").success, false);
});
test("a cookie domain with a leading dot is rejected", () => {
  assert.equal(sessionCookieDomainSchema.safeParse(".example.com").success, false);
});
