import assert from "node:assert/strict";
import test from "node:test";

import type { Order, OrderItem, OrderRefund } from "../../generated/payload-types";

import { toOrderDetail } from "./order.mapper";

const context = {
  customerCancelUntil: "paid",
  hasVerifyingAttempt: false,
  needsRefundDestination: false,
  takesReturns: false,
} as const;

const order: Order = {
  createdAt: "2026-12-01T08:30:00.000Z",
  customer: 7,
  customerSnapshot: { firstName: "سارا", lastName: "احمدی", phone: "09120000000", },
  discountAmount: 100_000,
  discountSnapshot: null,
  finalAmount: 1_050_000,
  id: 1001,
  idempotencyKey: "order-key-1001",
  number: "NX-00001001",
  paymentDeadline: "2026-12-01T09:00:00.000Z",
  shippingAddressSnapshot: {
    addressLine: "خیابان آزادی",
    city: "تهران",
    plaque: "12",
    postalCode: "1234567890",
    province: "تهران",
    recipientFirstName: "سارا",
    recipientLastName: "احمدی",
    recipientPhone: "09120000000",
    unit: "3",
  },
  shippingAmount: 60_000,
  shippingMethodSnapshot: {
    code: "post",
    deliveryEstimate: "۳ تا ۵ روز کاری",
    paymentMode: "prepaid",
    price: 60_000,
    provider: "post",
    title: "پست پیشتاز",
    trackingUrlTemplate: "https://tracking.post.ir/?id={code}",
  },
  status: "shipped",
  subtotal: 1_000_000,
  taxAmount: 90_000,
  taxSnapshot: { pricesIncludeTax: false, rateBasisPoints: 1000, },
  trackingCode: "ABC-1",
  updatedAt: "2026-12-02T08:30:00.000Z",
};

const item: OrderItem = {
  createdAt: "2026-12-01T08:30:00.000Z",
  id: 51,
  lineTotal: 1_000_000,
  order: 1001,
  pricingSnapshot: { baseUnitPrice: 500_000, effectiveUnitPrice: 500_000, source: "base", },
  productSnapshot: {
    productId: "3",
    slug: "mug",
    sku: "MUG-1",
    title: "ماگ",
    variantId: "4",
    variantTitle: "سفید",
  },
  quantity: 2,
  unitPrice: 500_000,
  updatedAt: "2026-12-01T08:30:00.000Z",
};

const refund: OrderRefund = {
  amount: 50_000,
  cause: "other",
  createdAt: "2026-12-03T08:30:00.000Z",
  destination: { sheba: "IR000000000000000000000000", },
  id: 9,
  payment: 11,
  reason: "partial",
  status: "pending",
  updatedAt: "2026-12-03T08:30:00.000Z",
};

test("the detail carries the number, date, amounts, shipping method and tracking link", () => {
  const detail = toOrderDetail(order, { context, items: [item], paidAt: "2026-12-01T09:00:00.000Z", refunds: [refund], returns: [], });

  assert.equal(detail.number, "NX-00001001");
  assert.equal(detail.createdAt, "2026-12-01T08:30:00.000Z");
  assert.equal(detail.subtotal, 1_000_000);
  assert.equal(detail.discountAmount, 100_000);
  assert.equal(detail.shippingAmount, 60_000);
  assert.equal(detail.taxAmount, 90_000);
  assert.equal(detail.finalAmount, 1_050_000);
  assert.equal(detail.taxIncludedInPrices, false);
  assert.deepEqual(detail.shippingMethod, {
    deliveryEstimate: "۳ تا ۵ روز کاری",
    paymentMode: "prepaid",
    provider: "post",
    title: "پست پیشتاز",
  });
  assert.equal(detail.trackingCode, "ABC-1");
  assert.equal(detail.trackingUrl, "https://tracking.post.ir/?id=ABC-1");
  assert.equal(detail.paidAt, "2026-12-01T09:00:00.000Z");
  assert.equal(detail.customer.phone, order.customerSnapshot.phone);
  assert.equal(detail.customer.name, `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`);
  assert.equal(detail.address.fullAddress, "خیابان آزادی، پلاک 12، واحد 3");
  assert.equal(detail.address.receiverName, "سارا احمدی");
  assert.deepEqual(detail.items.map(({ id, lineTotal, }) => ({ id, lineTotal, })), [{ id: 51, lineTotal: 1_000_000, }]);
  assert.deepEqual(detail.refunds.map(({ hasDestination, id, }) => ({ hasDestination, id, })), [{ hasDestination: true, id: 9, }]);
});

test("an old order with no provider, payment mode or tracking code yields nulls", () => {
  const old: Order = {
    ...order,
    shippingMethodSnapshot: {
      code: "legacy",
      deliveryEstimate: "یک هفته",
      price: 60_000,
      title: "ارسال عادی",
    },
    taxSnapshot: null,
    trackingCode: null,
  };
  const detail = toOrderDetail(old, { context, items: [], paidAt: null, refunds: [], returns: [], });

  assert.deepEqual(detail.shippingMethod, {
    deliveryEstimate: "یک هفته",
    paymentMode: null,
    provider: null,
    title: "ارسال عادی",
  });
  assert.equal(detail.taxIncludedInPrices, false);
  assert.equal(detail.trackingCode, null);
  assert.equal(detail.trackingUrl, null);
});

test("an old order whose stored tax snapshot is the empty group reports no tax included", () => {
  const detail = toOrderDetail(
    { ...order, taxSnapshot: { pricesIncludeTax: false, rateBasisPoints: null, }, },
    { context, items: [], paidAt: null, refunds: [], returns: [], },
  );

  assert.equal(detail.taxIncludedInPrices, false);
});

test("a tax snapshot with prices including tax reports it", () => {
  const detail = toOrderDetail(
    { ...order, taxSnapshot: { pricesIncludeTax: true, rateBasisPoints: 1000, }, },
    { context, items: [], paidAt: null, refunds: [], returns: [], },
  );

  assert.equal(detail.taxIncludedInPrices, true);
});

test("a template that does not give a valid URL yields no tracking link", () => {
  const detail = toOrderDetail(
    { ...order, shippingMethodSnapshot: { ...order.shippingMethodSnapshot, trackingUrlTemplate: "track {code}", }, },
    { context, items: [], paidAt: null, refunds: [], returns: [], },
  );

  assert.equal(detail.trackingCode, "ABC-1");
  assert.equal(detail.trackingUrl, null);
});
