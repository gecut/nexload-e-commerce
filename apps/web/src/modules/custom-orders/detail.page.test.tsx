import type { CustomOrderDetail } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderDetailPage } from "./detail.page";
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
      <CustomOrderDetailPage downloadBaseUrl="https://api.example.test/rpc/" initial={order} />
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

test("detail subtracts balancePaid from balanceAmount, shows تسویهٔ پرداخت‌شده when > 0, and hides pay when remainder is 0", () => {
  const unpaidHtml = renderDetail(makeOrder("awaiting-balance", { balanceAmount: 14_000_000, balancePaid: 0 }));

  assert.doesNotMatch(unpaidHtml, /تسویهٔ پرداخت‌شده/);

  const partialHtml = renderDetail(
    makeOrder("awaiting-balance", { balanceAmount: 14_000_000, balancePaid: 4_000_000 }),
  );

  assert.match(partialHtml, /تسویهٔ پرداخت‌شده/);
  assert.match(partialHtml, /۴٬۰۰۰٬۰۰۰ تومان/);
  assert.match(partialHtml, /<dt>باقی‌مانده<\/dt><dd[^>]*>۱۰٬۰۰۰٬۰۰۰ تومان/);
  assert.match(partialHtml, />پرداخت باقی‌مانده<\/button>/);

  const settledHtml = renderDetail(
    makeOrder("awaiting-balance", { balanceAmount: 14_000_000, balancePaid: 14_000_000 }),
  );

  assert.match(settledHtml, /تسویهٔ پرداخت‌شده/);
  assert.doesNotMatch(settledHtml, />پرداخت باقی‌مانده<\/button>/);
});

test("detail lists only active files per placement and shows فایلی ثبت نشده when none is active", () => {
  const inactiveOnlyHtml = renderDetail(
    makeOrder("deposit-paid", {
      files: [
        {
          active: false,
          id: 55,
          placementCode: "front",
          replacedAt: "2026-12-01T12:00:00.000Z",
          replacementReason: "low dpi",
        },
      ],
    }),
  );

  assert.doesNotMatch(inactiveOnlyHtml, /custom-orders\/files\/55/);
  assert.doesNotMatch(inactiveOnlyHtml, /دانلود فایل/);
  assert.match(inactiveOnlyHtml, /فایلی ثبت نشده/);

  const replacedHtml = renderDetail(
    makeOrder("deposit-paid", {
      files: [
        {
          active: false,
          id: 55,
          placementCode: "front",
          replacedAt: "2026-12-01T12:00:00.000Z",
          replacementReason: "low dpi",
        },
        {
          active: true,
          id: 77,
          placementCode: "front",
          replacedAt: null,
          replacementReason: null,
        },
      ],
    }),
  );

  assert.doesNotMatch(replacedHtml, /custom-orders\/files\/55/);
  // The route passes the download base: the link joins it without a doubled slash.
  assert.match(replacedHtml, /href="https:\/\/api\.example\.test\/rpc\/custom-orders\/files\/77"/);
});

test("cancelled and expired details replace progress with danger StatusMessage", () => {
  const cancelledHtml = renderDetail(makeOrder("cancelled", { cancellationReason: "درخواست مشتری" }));

  assert.match(cancelledHtml, /tone-danger|role="alert"/);
  assert.match(cancelledHtml, /درخواست مشتری/);

  const expiredHtml = renderDetail(makeOrder("expired"));

  assert.match(expiredHtml, /tone-danger|role="alert"/);
  assert.match(expiredHtml, /مهلت پرداخت بیعانهٔ این سفارش به پایان رسیده است/);
});

test("detail renders static title, shows order number once in description, and uses «،» before the date", () => {
  const html = renderDetail(makeOrder("awaiting-deposit"));

  assert.match(html, />جزئیات سفارش اختصاصی<\/h1>/);
  assert.equal(html.match(/NXC-00000042/g)?.length, 1);
  assert.match(html, /NXC-00000042<\/span><\/span>، /);
  assert.doesNotMatch(html, /NXC-00000042<\/code>\s*·/);
});

test("the mobile number of the address reads the way customers write it", () => {
  const order = makeOrder("in-production");
  const html = renderDetail({ ...order, address: { ...order.address, phone: "+989123456789" } });

  assert.ok(html.includes("09123456789"));
  assert.ok(!html.includes("+98"));
});
