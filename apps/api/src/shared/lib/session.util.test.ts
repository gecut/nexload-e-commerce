import assert from "node:assert/strict";
import test from "node:test";

import { cartOwnerAssertionHeaders, cartOwnerInput } from "./session.util";

test(
  "a customer cart owner is asserted with its session version", () => {
    const headers = cartOwnerAssertionHeaders({ customerId: 7, sessionVersion: 3, });

    assert.equal(
      headers["x-customer-id"], "7"
    );
    assert.equal(
      headers["x-customer-session-version"], "3"
    );
  }
);

test(
  "a guest cart owner is asserted with its anonymous session id", () => {
    const headers = cartOwnerAssertionHeaders({ anonymousSessionId: "guest-1", });

    assert.equal(
      headers["x-anonymous-session-id"], "guest-1"
    );
    assert.equal(
      headers["x-customer-session-version"], undefined
    );
  }
);

test(
  "a customer cart owner cannot be built without a session version", () => {
    // @ts-expect-error The customer variant of a cart owner requires sessionVersion.
    const owner: Parameters<typeof cartOwnerAssertionHeaders>[0] = { customerId: 7, };

    assert.ok(owner);
  }
);

test(
  "the CMS cart input of a customer carries the customer id only", () => {
    assert.deepEqual(
      cartOwnerInput({ customerId: 7, sessionVersion: 3, }), { customerId: 7, }
    );
  }
);

test(
  "the CMS cart input of a guest carries the anonymous session id", () => {
    assert.deepEqual(
      cartOwnerInput({ anonymousSessionId: "guest-1", }), { anonymousSessionId: "guest-1", }
    );
  }
);
