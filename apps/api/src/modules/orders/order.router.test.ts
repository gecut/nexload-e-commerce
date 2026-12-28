import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { cmsError, cookieFor, errorBody, mockCms, send, writtenSession } from "../../../test/rpc-harness";

const cms = mockCms("orders.getReceiptForCustomer");

const receipt = {
  address: {
    city: "تهران",
    fullAddress: "خیابان آزادی، پلاک ۱",
    phone: "+989120000000",
    postalCode: "1234567890",
    province: "تهران",
    receiverName: "سارا احمدی",
  },
  buyer: { name: "سارا احمدی", phone: "+989120000000", },
  createdAt: "2026-12-20T10:00:00.000Z",
  discountAmount: 0,
  finalAmount: 550_000,
  lines: [{
    id: 5,
    lineTotal: 500_000,
    quantity: 2,
    sku: "SKU-5",
    title: "کالا",
    unitPrice: 250_000,
    variantTitle: "مشکی",
  }],
  number: "NX-00001001",
  paidAt: "2026-12-20T10:05:00.000Z",
  refunds: [],
  seller: { name: "فروشگاه", phone: null, },
  shippingAmount: 50_000,
  shippingMethod: { deliveryEstimate: "۳ روز", paymentMode: null, provider: null, title: "پست", },
  subtotal: 500_000,
  taxAmount: 0,
  taxIncludedInPrices: false,
};

beforeEach(() => {
  cms.reset();
  captureLogs("api");
});

test("the receipt is asked for the signed-in customer and answers as the CMS gave it", async () => {
  cms.stub("orders.getReceiptForCustomer", async () => receipt);
  const response = await send("GET", "/orders/41/receipt", { cookie: cookieFor(1_001), });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), receipt);
  assert.deepEqual(cms.calls, [{ input: { customerId: 1_001, orderId: "41", }, operation: "orders.getReceiptForCustomer", }]);
});

test("the receipt of an order that is not paid answers CONFLICT and keeps the session", async () => {
  cms.stub("orders.getReceiptForCustomer", async () => { throw cmsError("CONFLICT", 409); });
  const response = await send("GET", "/orders/41/receipt", { cookie: cookieFor(1_001), });

  assert.equal(response.status, 409);
  assert.equal((await errorBody(response)).code, "CONFLICT");
  assert.equal(writtenSession(response), null);
});

test("the receipt without a session answers UNAUTHORIZED and calls no CMS operation", async () => {
  const response = await send("GET", "/orders/41/receipt");

  assert.equal(response.status, 401);
  assert.deepEqual(cms.calls, []);
});
