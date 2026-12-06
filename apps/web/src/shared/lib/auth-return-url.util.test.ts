import assert from "node:assert/strict";
import test from "node:test";

import { getSafeReturnUrl } from "./auth-return-url.util";

test("a local path keeps its query and fragment", () => {
  assert.equal(getSafeReturnUrl("/shop?x=1#y"), "/shop?x=1#y");
});

test("a tab after the first slash is rejected", () => {
  assert.equal(getSafeReturnUrl("/\t/evil.com"), null);
});

test("a newline after the first slash is rejected", () => {
  assert.equal(getSafeReturnUrl("/\n/evil.com"), null);
});

test("a protocol-relative URL is rejected", () => {
  assert.equal(getSafeReturnUrl("//evil.com"), null);
});

test("a slash and backslash prefix is rejected", () => {
  assert.equal(getSafeReturnUrl("/\\evil.com"), null);
});

test("an absolute URL is rejected", () => {
  assert.equal(getSafeReturnUrl("https://evil.com"), null);
});

test("a missing value is rejected", () => {
  assert.equal(getSafeReturnUrl(null), null);
});

test("a path the URL parser cannot read is rejected", () => {
  assert.equal(getSafeReturnUrl("//["), null);
});

for (const value of ["/.//evil.com", "/..//evil.com", "/%2e//evil.com", "/./\\evil.com"]) {
  test(`a dot segment that leaves a protocol-relative path is rejected: ${JSON.stringify(value)}`, () => {
    assert.equal(getSafeReturnUrl(value), null);
  });
}

test("a dot segment that stays on a local path is normalized", () => {
  assert.equal(getSafeReturnUrl("/a/../shop"), "/shop");
});
