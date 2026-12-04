import assert from "node:assert/strict";
import test from "node:test";

import {
  clearCookieHeaders,
  readGuestId,
  readSessionToken,
  sessionCookieDomainSchema,
  setCookieHeaders
} from "./session-cookies";

test("the new cookie wins over the legacy one", () => {
  assert.deepEqual(readSessionToken("nexload_session=old; nexload_sid=new"), { legacy: false, token: "new" });
  assert.deepEqual(readSessionToken("nexload_session=old"), { legacy: true, token: "old" });
  assert.equal(readSessionToken("other=1"), null);
  assert.equal(readSessionToken(null), null);
});
test("the new guest cookie wins over the legacy one", () => {
  assert.deepEqual(readGuestId("nexload_guest_session=old; nexload_gid=new"), { legacy: false, value: "new" });
  assert.deepEqual(readGuestId("nexload_guest_session=old"), { legacy: true, value: "old" });
  assert.equal(readGuestId("nexload_gid="), null);
  assert.equal(readGuestId(null), null);
});
test("a production session cookie carries the domain and Secure", () => {
  assert.deepEqual(setCookieHeaders({ domain: "kolahatbox.ir", maxAgeSeconds: 604_800, name: "nexload_sid", secure: true, value: "t" }),
    ["nexload_sid=t; Max-Age=604800; Path=/; Domain=kolahatbox.ir; HttpOnly; Secure; SameSite=Lax"]);
});
test("a local cookie has no domain and no Secure", () => {
  assert.deepEqual(setCookieHeaders({ domain: "", maxAgeSeconds: 60, name: "nexload_gid", secure: false, value: "g" }),
    ["nexload_gid=g; Max-Age=60; Path=/; HttpOnly; SameSite=Lax"]);
});
test("clearing a cookie sets Max-Age=0 with the same scope", () => {
  assert.deepEqual(clearCookieHeaders({ domain: "kolahatbox.ir", name: "nexload_sid", secure: true }),
    ["nexload_sid=; Max-Age=0; Path=/; Domain=kolahatbox.ir; HttpOnly; Secure; SameSite=Lax"]);
});
test("the cookie domain is empty or a bare host name", () => {
  assert.equal(sessionCookieDomainSchema.parse(undefined), "");
  assert.equal(sessionCookieDomainSchema.parse(" kolahatbox.ir "), "kolahatbox.ir");
  assert.equal(sessionCookieDomainSchema.safeParse("https://kolahatbox.ir").success, false);
  assert.equal(sessionCookieDomainSchema.safeParse("a.ir; HttpOnly").success, false);
  assert.equal(sessionCookieDomainSchema.safeParse(".kolahatbox.ir").success, false);
});
