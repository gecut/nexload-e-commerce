import assert from "node:assert/strict";
import test from "node:test";

import { cmsOperations } from "./index";

test(
  "exports the direct commerce CMS operation tree", () => {
    assert.equal(
      typeof cmsOperations.catalog.listStorefrontProducts, "object"
    );
    assert.equal(
      typeof cmsOperations.checkout.placeOrder, "object"
    );
    assert.equal(
      typeof cmsOperations.carts.quote, "object"
    );
    assert.equal(
      typeof cmsOperations.payments.recordVerification, "object"
    );
    assert.equal(
      typeof cmsOperations.notifications.listForCustomer, "object"
    );
    assert.equal(
      typeof cmsOperations.notifications.unreadCount, "object"
    );
    assert.equal(
      typeof cmsOperations.notifications.markRead, "object"
    );
    assert.equal(
      typeof cmsOperations.notifications.markAllRead, "object"
    );
    assert.equal(
      "query" in cmsOperations, false
    );
    assert.equal(
      "command" in cmsOperations, false
    );
  }
);
