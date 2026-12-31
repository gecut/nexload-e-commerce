import assert from "node:assert/strict";
import test from "node:test";

import { orderReceiptSchema } from "@repo/contracts/cms";
import * as z from "zod";

import type { Order, OrderItem, OrderRefund } from "../../generated/payload-types";

import { toOrderReceipt } from "./receipt.mapper";

const order: Order = {
  createdAt: "2026-12-01T08:30:00.000Z",
  customer: 7,
  customerSnapshot: { firstName: "سارا", lastName: "احمدی", phone: "+989120000000", },
  discountAmount: 100_000,
  discountSnapshot: null,
  finalAmount: 1_270_000,
  id: 1001,
  idempotencyKey: "order-key-1001",
  number: "NX-00001001",
  paymentDeadline: "2026-12-01T09:00:00.000Z",
  shippingAddressSnapshot: {
    addressLine: "خیابان آزادی",
    city: "ری",
    plaque: "12",
    postalCode: "1234567890",
    province: "تهران",
    recipientFirstName: "علی",
    recipientLastName: "رضایی",
    recipientPhone: "+989121111111",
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
  },
  status: "shipped",
  subtotal: 1_200_000,
  taxAmount: 110_000,
  taxSnapshot: { pricesIncludeTax: false, rateBasisPoints: 1000, },
  updatedAt: "2026-12-02T08:30:00.000Z",
};

const line = (id: number, sku: string, quantity: number, unitPrice: number, lineTotal: number): OrderItem => ({
  createdAt: "2026-12-01T08:30:00.000Z",
  id,
  lineTotal,
  order: 1001,
  pricingSnapshot: { baseUnitPrice: 500_000, effectiveUnitPrice: unitPrice, source: "sale", },
  productSnapshot: { productId: "3", sku, slug: "mug", title: "ماگ", variantId: "4", variantTitle: "سفید", },
  quantity,
  unitPrice,
  updatedAt: "2026-12-01T08:30:00.000Z",
});

const items = [line(51, "MUG-1", 2, 400_000, 800_000), line(52, "MUG-2", 1, 400_000, 400_000)];

const refund = (id: number, status: OrderRefund["status"], amount: number, transferredAt: null | string = null): OrderRefund => ({
  amount,
  cause: "return",
  createdAt: "2026-12-03T08:30:00.000Z",
  destination: { holderName: "سارا احمدی", sheba: "IR580540105180021273113007", },
  id,
  payment: 11,
  reason: "توضیح داخلی",
  status,
  transferredAt,
  updatedAt: "2026-12-03T08:30:00.000Z",
});

const parts = {
  items,
  paidAt: "2026-12-01T08:40:00.000Z",
  refunds: [],
  seller: { name: "فروشگاه", phone: "02188776655", },
};

/** What the lines, the discount, the shipping and an added tax come to. */
const sumOf = (receipt: ReturnType<typeof toOrderReceipt>) => receipt.lines.reduce((sum, { lineTotal, }) => sum + lineTotal, 0)
  - receipt.discountAmount
  + receipt.shippingAmount
  + (receipt.taxIncludedInPrices ? 0 : receipt.taxAmount);

test("the receipt repeats what the order recorded, and its amounts add up", async () => {
  const receipt = toOrderReceipt(order, parts);

  assert.deepEqual(receipt.lines, [
    { id: 51, lineTotal: 800_000, quantity: 2, sku: "MUG-1", title: "ماگ", unitPrice: 400_000, variantTitle: "سفید", },
    { id: 52, lineTotal: 400_000, quantity: 1, sku: "MUG-2", title: "ماگ", unitPrice: 400_000, variantTitle: "سفید", }
  ]);
  assert.equal(receipt.subtotal, 1_200_000);
  assert.equal(receipt.finalAmount, 1_270_000);
  assert.equal(sumOf(receipt), 1_270_000);
  assert.equal(receipt.number, "NX-00001001");
  assert.deepEqual(receipt.seller, { name: "فروشگاه", phone: "02188776655", });
  assert.deepEqual(receipt.buyer, { name: "سارا احمدی", phone: "+989120000000", });
  assert.equal(receipt.address.receiverName, "علی رضایی");
  assert.equal(receipt.address.phone, "+989121111111");
  assert.equal(receipt.address.fullAddress, "خیابان آزادی، پلاک 12، واحد 3");
  assert.equal(receipt.shippingMethod.title, "پست پیشتاز");
  // The endpoint encodes the receipt; a schema with a one-way transform would throw here.
  assert.equal((await z.encodeAsync(orderReceiptSchema, receipt)).finalAmount, 1_270_000);
});

test("a tax inside the prices is named and never added", () => {
  const receipt = toOrderReceipt(
    { ...order, finalAmount: 1_160_000, taxAmount: 100_000, taxSnapshot: { pricesIncludeTax: true, rateBasisPoints: 1000, }, },
    parts,
  );

  assert.equal(receipt.taxIncludedInPrices, true);
  assert.equal(receipt.taxAmount, 100_000);
  assert.equal(sumOf(receipt), 1_160_000);
});

test("only money that went back stands on the receipt, without the account and the reason", () => {
  const receipt = toOrderReceipt({ ...order, status: "cancelled", }, {
    ...parts,
    refunds: [
      refund(1, "paid", 300_000, "2026-12-05T08:30:00.000Z"),
      refund(2, "pending", 800_000),
      refund(3, "rejected", 50_000)
    ],
  });

  assert.deepEqual(receipt.refunds, [{ amount: 300_000, transferredAt: "2026-12-05T08:30:00.000Z", }]);
  assert.equal(receipt.finalAmount, 1_270_000, "a refund does not rewrite what was sold");
});

test("an order that is not paid has no payment time, and a shop without a phone has none", () => {
  const receipt = toOrderReceipt(order, { ...parts, paidAt: null, seller: { name: "فروشگاه", phone: null, }, });

  assert.equal(receipt.paidAt, null);
  assert.equal(receipt.seller.phone, null);
});
