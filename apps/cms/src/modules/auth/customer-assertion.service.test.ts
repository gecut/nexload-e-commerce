import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { readCustomerAssertion } from "./customer-assertion.service";

const SECRET = "unit-test-customer-assertion-secret";
const NOW = Date.UTC(2026, 11, 4, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW / 1_000);

function assertionHeaders(input: {
  customerId: number;
  issuedAt?: number;
  signedVersion: number;
  versionHeader?: string;
}): Headers {
  const issuedAt = String(input.issuedAt ?? NOW_SECONDS);
  const signature = createHmac("sha256", SECRET)
    .update(`${input.customerId}:${input.signedVersion}:${issuedAt}`)
    .digest("base64url");
  const headers = new Headers({
    "x-customer-id": String(input.customerId),
    "x-customer-issued-at": issuedAt,
    "x-customer-signature": signature,
  });

  if (input.versionHeader !== undefined) headers.set("x-customer-session-version", input.versionHeader);

  return headers;
}

test("a valid assertion returns the session version it carries", () => {
  const headers = assertionHeaders({ customerId: 7, signedVersion: 4, versionHeader: "4" });

  assert.deepEqual(
    readCustomerAssertion({ expectedCustomerId: 7, headers, now: NOW, secret: SECRET }),
    { sessionVersion: 4 },
  );
});

test("a signature made for another version than the header is rejected", () => {
  const headers = assertionHeaders({ customerId: 7, signedVersion: 3, versionHeader: "4" });

  assert.equal(readCustomerAssertion({ expectedCustomerId: 7, headers, now: NOW, secret: SECRET }), null);
});

test("an assertion 61 seconds old is rejected", () => {
  const headers = assertionHeaders({
    customerId: 7,
    issuedAt: NOW_SECONDS - 61,
    signedVersion: 4,
    versionHeader: "4",
  });

  assert.equal(readCustomerAssertion({ expectedCustomerId: 7, headers, now: NOW, secret: SECRET }), null);
});

test("an assertion without the session version header is rejected", () => {
  const headers = assertionHeaders({ customerId: 7, signedVersion: 4 });

  assert.equal(readCustomerAssertion({ expectedCustomerId: 7, headers, now: NOW, secret: SECRET }), null);
});

test("an assertion for another customer is rejected", () => {
  const headers = assertionHeaders({ customerId: 7, signedVersion: 4, versionHeader: "4" });

  assert.equal(readCustomerAssertion({ expectedCustomerId: 8, headers, now: NOW, secret: SECRET }), null);
});
