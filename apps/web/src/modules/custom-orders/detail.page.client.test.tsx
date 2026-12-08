import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderDetailPage } from "./detail.page.client";
import { type CustomOrderStatus, customOrderStatusLabels } from "./status.util";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function makeOrder(status: CustomOrderStatus, overrides: Partial<CustomOrderDetail> = {}): CustomOrderDetail {
  return {
    address: {
      city: "تهران",
      fullAddress: "خیابان آزادی، پلاک ۱",
      phone: "09123456789",
      postalCode: "1234567890",
      province: "تهران",
      receiverName: "سارا احمدی",
    },
    adjustments: [],
    adjustmentTotal: 0,
    availableActions: [],
    balanceAmount: 14_000_000,
    balancePaid: 0,
    cancellationReason: null,
    cancelledAt: null,
    configurationSnapshot: {
      appliedTier: { discountBasisPoints: 1_000, minimumQuantity: 100 },
      colors: [
        {
          code: "black",
          fullBolts: false,
          hex: "#111111",
          lineTotal: 20_000_000,
          quantity: 100,
          sizes: [{ quantity: 100, sizeId: 1, title: "S" }],
          title: "مشکی",
        },
      ],
      fabric: {
        boltLengthCm: 4_000,
        boltPrice: 8_000_000,
        capacity: 160,
        id: 2,
        title: "کتان ضخیم",
      },
      fullBoltDiscountBasisPoints: 500,
      model: {
        consumptionCm: 25,
        id: 1,
        laborPrice: 150_000,
        title: "کلاه بیسبالی",
      },
      placements: [
        {
          code: "front",
          methodId: 10,
          methodTitle: "گلدوزی",
          title: "جلو",
          unitPrice: 80_000,
        },
      ],
    },
    createdAt: "2026-12-01T10:00:00.000Z",
    deliveredAt: null,
    depositAmount: 6_000_000,
    depositDeadline: "2026-12-02T10:00:00.000Z",
    depositPaid: 6_000_000,
    depositRateBasisPoints: 3_000,
    fabricTitle: "کتان ضخیم",
    files: [
      {
        active: true,
        id: 77,
        placementCode: "front",
        replacedAt: null,
        replacementReason: null,
      },
    ],
    goodsTotal: 20_000_000,
    id: 42,
    modelTitle: "کلاه بیسبالی",
    notes: null,
    number: "NXC-00000042",
    orderTotal: 20_000_000,
    payments: [],
    shippedAt: null,
    shippingAmount: 120_000,
    shippingMethod: {
      deliveryEstimate: "۲ تا ۴ روز کاری",
      paymentMode: "prepaid",
      provider: "post",
      title: "پست پیشتاز",
    },
    status,
    taxAddedToTotal: 0,
    taxAmount: 0,
    taxSnapshot: null,
    totalQuantity: 100,
    trackingCode: null,
    trackingUrl: null,
    ...overrides,
  };
}

function renderDetail(order: CustomOrderDetail) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <CustomOrderDetailPage initial={order} />
    </AppRouterContext.Provider>,
  );
}

test("detail renders no cancel or edit control in any status", () => {
  const statuses = Object.keys(customOrderStatusLabels) as CustomOrderStatus[];

  for (const status of statuses) {
    const html = renderDetail(makeOrder(status));

    assert.doesNotMatch(html, /لغو سفارش/);
    assert.doesNotMatch(html, /ویرایش/);
  }
});

test("detail shows pay-deposit only in awaiting-deposit and pay-balance only in awaiting-balance", () => {
  const depositHtml = renderDetail(makeOrder("awaiting-deposit", { depositPaid: 0 }));

  assert.match(depositHtml, />پرداخت بیعانه<\/button>/);
  assert.doesNotMatch(depositHtml, />پرداخت باقی‌مانده<\/button>/);

  const balanceHtml = renderDetail(makeOrder("awaiting-balance"));

  assert.match(balanceHtml, />پرداخت باقی‌مانده<\/button>/);
  assert.doesNotMatch(balanceHtml, />پرداخت بیعانه<\/button>/);

  const productionHtml = renderDetail(makeOrder("in-production"));

  assert.doesNotMatch(productionHtml, />پرداخت بیعانه<\/button>/);
  assert.doesNotMatch(productionHtml, />پرداخت باقی‌مانده<\/button>/);
});

test("cancelled detail replaces progress with danger StatusMessage carrying the reason", () => {
  const html = renderDetail(makeOrder("cancelled", { cancellationReason: "درخواست مشتری" }));

  assert.match(html, /tone-danger|role="alert"/);
  assert.match(html, /درخواست مشتری/);
});

test("detail renders static title and shows order number once in description", () => {
  const html = renderDetail(makeOrder("awaiting-deposit"));

  assert.match(html, />جزئیات سفارش اختصاصی<\/h1>/);
  assert.equal(html.match(/NXC-00000042/g)?.length, 1);
});
