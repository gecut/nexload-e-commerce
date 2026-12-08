import assert from "node:assert/strict";
import test from "node:test";

import type { CustomOrder, Payment } from "../../generated/payload-types";

import { capturedBalance, capturedDeposit } from "./_payment-state.service";
import { toCustomOrderDetail } from "./custom-order.mapper";

const ORDER = {
  adjustmentTotal: 100_000,
  configurationSnapshot: {
    appliedTier: null,
    colors: [{
      code: "black",
      fullBolts: false,
      hex: "#000000",
      lineTotal: 1_000_000,
      quantity: 1,
      sizes: [{ quantity: 1, sizeId: 1, title: "استاندارد", }],
      title: "مشکی",
    }],
    fabric: { boltLengthCm: 1_000, boltPrice: 0, capacity: 10, id: 1, title: "پارچه آزمایشی", },
    fullBoltDiscountBasisPoints: 0,
    model: { consumptionCm: 100, id: 1, laborPrice: 0, title: "مدل آزمایشی", },
    placements: [],
  },
  createdAt: "2026-12-01T10:00:00.000Z",
  customer: 7,
  customerSnapshot: { firstName: "مشتری", lastName: "آزمایشی", phone: "09120000007", },
  depositAmount: 500_000,
  depositDeadline: "2026-12-02T10:00:00.000Z",
  depositRateBasisPoints: 5_000,
  goodsTotal: 1_000_000,
  id: 41,
  number: "NXC-00000041",
  orderTotal: 1_000_000,
  shippingAddressSnapshot: {
    addressLine: "خیابان آزمایش",
    city: "تهران",
    plaque: "1",
    postalCode: "1234567890",
    province: "تهران",
    recipientFirstName: "مشتری",
    recipientLastName: "آزمایشی",
    recipientPhone: "09120000007",
  },
  shippingAmount: 0,
  shippingMethodSnapshot: { code: "post", deliveryEstimate: "۳ روز", price: 0, title: "پست", },
  status: "awaiting-balance",
  taxAddedToTotal: 0,
  taxAmount: 0,
  taxSnapshot: null,
  totalQuantity: 1,
  updatedAt: "2026-12-01T10:00:00.000Z",
} as unknown as CustomOrder;

function payment(id: number, purpose: Payment["purpose"], paidAmount: number): Payment {
  return {
    amount: paidAmount,
    createdAt: "2026-12-01T11:00:00.000Z",
    id,
    paidAmount,
    purpose,
    status: paidAmount > 0 ? "paid" : "pending",
  } as unknown as Payment;
}

const PAYMENTS = [
  payment(1, "deposit", 500_000),
  payment(2, "balance", 0),
  payment(3, "balance", 350_000),
];

void test("capturedBalance sums the paid amount of balance payments only", () => {
  assert.equal(capturedBalance(PAYMENTS), 350_000);
  assert.equal(capturedDeposit(PAYMENTS), 500_000);
});

void test("toCustomOrderDetail keeps the balance owed apart from the captured balance", () => {
  const detail = toCustomOrderDetail(ORDER, {
    adjustments: [],
    balancePaid: capturedBalance(PAYMENTS),
    depositPaid: capturedDeposit(PAYMENTS),
    files: [],
    payments: PAYMENTS,
  });

  // 1_000_000 + 100_000 adjustment + 0 shipping − 500_000 deposit.
  assert.equal(detail.balanceAmount, 600_000);
  assert.equal(detail.balancePaid, 350_000);
  assert.equal(detail.depositPaid, 500_000);
  assert.deepEqual(detail.payments.map(({ purpose, }) => purpose), ["deposit", "balance", "balance"]);
});
