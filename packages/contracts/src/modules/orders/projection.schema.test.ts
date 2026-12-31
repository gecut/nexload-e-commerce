import assert from "node:assert/strict";
import test from "node:test";

import * as z from "zod";

import { orderReceiptSchema } from "./projection.schema";

test("a receipt encodes the recorded order unchanged, with a line at the sale price", async () => {
  const receipt = {
    address: {
      addressLine: "خیابان آزادی",
      city: "تهران",
      fullAddress: "تهران، خیابان آزادی، پلاک ۱",
      phone: "+989121234567",
      plaque: "۱",
      postalCode: "1234567890",
      province: "تهران",
      receiverName: "علی رضایی",
      recipientFirstName: "علی",
      recipientLastName: "رضایی",
      recipientPhone: "+989121234567",
      unit: null,
    },
    buyer: { name: "مریم رضایی", phone: "+989121234568", },
    createdAt: "2026-12-20T08:00:00.000Z",
    discountAmount: 0,
    finalAmount: 650_000,
    lines: [{
      id: 4,
      lineTotal: 600_000,
      quantity: 2,
      sku: "CAP-1",
      title: "کلاه",
      unitPrice: 300_000,
      variantTitle: "مشکی",
    }],
    number: "1001",
    paidAt: "2026-12-20T08:05:00.000Z",
    refunds: [{ amount: 300_000, transferredAt: "2026-12-26T00:00:00.000Z", }],
    seller: { name: "فروشگاه", phone: null, },
    shippingAmount: 50_000,
    shippingMethod: { deliveryEstimate: "۳ روز", paymentMode: null, provider: null, title: "پست", },
    subtotal: 600_000,
    taxAmount: 0,
    taxIncludedInPrices: true,
  };

  assert.deepEqual(await z.encodeAsync(orderReceiptSchema, receipt), receipt);
});
