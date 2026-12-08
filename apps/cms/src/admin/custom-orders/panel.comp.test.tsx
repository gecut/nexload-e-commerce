import type { CustomOrderStaffView } from "@repo/contracts/custom-orders";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { formatMoney, money } from "@nexload-sdk/persian/money";

import { CustomOrderPanelView } from "./_panel-view.comp";

const baseView: CustomOrderStaffView = {
  actions: ["in-production", "replace-file"],
  adjustments: [],
  adjustmentTotal: 0,
  balanceAmount: 2_500_000,
  balancePaid: 0,
  configurationSnapshot: {
    appliedTier: null,
    colors: [
      {
        code: "black",
        fullBolts: true,
        hex: "#000000",
        lineTotal: 5_000_000,
        quantity: 16,
        sizes: [{ quantity: 16, sizeId: 1, title: "L" }],
        title: "مشکی",
      },
    ],
    fabric: {
      boltLengthCm: 4_000,
      boltPrice: 1_000_000,
      capacity: 8,
      id: 1,
      title: "کتان",
    },
    fullBoltDiscountBasisPoints: 500,
    model: {
      consumptionCm: 500,
      id: 1,
      laborPrice: 50_000,
      title: "بیسبالی",
    },
    placements: [],
  },
  customer: {
    fullName: "علی رضایی",
    id: 1,
    phone: "09123456789",
  },
  depositPaid: 2_500_000,
  events: [],
  files: [],
  goodsTotal: 5_000_000,
  notes: null,
  order: {
    availableActions: [],
    createdAt: "2026-12-01T10:00:00.000Z",
    depositAmount: 2_500_000,
    depositDeadline: "2026-12-02T10:00:00.000Z",
    fabricTitle: "کتان",
    id: 1,
    modelTitle: "بیسبالی",
    number: "NXC-00000001",
    orderTotal: 5_000_000,
    status: "design-review",
    totalQuantity: 16,
    trackingCode: null,
    trackingUrl: null,
  },
  payments: [],
  shippingAmount: 0,
  shippingMethod: {
    deliveryEstimate: "۳ روز کاری",
    paymentMode: "prepaid",
    provider: "post",
    title: "پست پیشتاز",
  },
  trackingRequired: false,
};

const noop = async () => {};

void test("panel hides adjustment form for employee (no add-adjustment action)", () => {
  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={baseView}
    />,
  );

  assert.equal(html.includes("custom-order-adjustment-amount"), false);
  assert.equal(html.includes("ثبت تعدیل"), false);
  assert.equal(html.includes("مشکی"), true);
  assert.equal(html.includes("۸۰ متر"), true);
  assert.equal(html.includes("۲ طاقه کامل"), true);
  assert.equal(html.includes("بدون تزئین"), true);
  assert.equal(html.includes("چاپ کارت کارگاه"), true);
});

void test("panel shows adjustment form for admin when add-adjustment action is present", () => {
  const adminView: CustomOrderStaffView = {
    ...baseView,
    actions: ["in-production", "add-adjustment", "cancel", "replace-file"],
  };

  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={adminView}
    />,
  );

  assert.equal(html.includes("custom-order-adjustment-amount"), true);
  assert.equal(html.includes("ثبت تعدیل"), true);
});

void test("panel renders paid balance payment with purpose and formatted amount", () => {
  const withPayment: CustomOrderStaffView = {
    ...baseView,
    payments: [
      {
        amount: 2_500_000,
        createdAt: "2026-12-03T10:00:00.000Z",
        id: 10,
        purpose: "balance",
        status: "paid",
      },
    ],
  };

  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={withPayment}
    />,
  );

  const formattedAmount = formatMoney(money(2_500_000, "IRT")) ?? "";

  assert.equal(html.includes("تسویه"), true);
  assert.equal(html.includes("پرداخت‌شده"), true);
  assert.equal(html.includes(formattedAmount), true);
  assert.equal(html.includes("مبلغ تسویه:"), true);
});

void test("panel renders empty payments message when no payments exist", () => {
  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={baseView}
    />,
  );

  assert.equal(html.includes("پرداختی ثبت نشده است."), true);
});

void test("panel renders tracking-code event labels and tracking code", () => {
  const withTrackingEvents: CustomOrderStaffView = {
    ...baseView,
    events: [
      {
        actor: "staff",
        actorName: "مدیر",
        createdAt: "2026-12-03T11:00:00.000Z",
        fromStatus: null,
        metadata: { correction: false, trackingCode: "TRK-1001" },
        note: null,
        toStatus: null,
        type: "ready-to-ship",
      },
      {
        actor: "staff",
        actorName: "مدیر",
        createdAt: "2026-12-04T12:00:00.000Z",
        fromStatus: null,
        metadata: { correction: true, trackingCode: "TRK-1002" },
        note: null,
        toStatus: null,
        type: "shipped",
      },
    ],
  };

  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={withTrackingEvents}
    />,
  );

  assert.equal(html.includes("ثبت کد رهگیری"), true);
  assert.equal(html.includes("TRK-1001"), true);
  assert.equal(html.includes("اصلاح کد رهگیری"), true);
  assert.equal(html.includes("TRK-1002"), true);
});

void test("panel shows the balance owed, the balance paid and the remainder from both", () => {
  const partlyPaid: CustomOrderStaffView = { ...baseView, balanceAmount: 2_500_000, balancePaid: 1_000_000 };
  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{}}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={partlyPaid}
    />,
  );
  const toman = (amount: number) => formatMoney(money(amount, "IRT")) ?? "";

  assert.equal(html.includes(`مبلغ تسویه:</strong> ${toman(2_500_000)}`), true);
  assert.equal(html.includes(`تسویهٔ پرداخت‌شده:</strong> ${toman(1_000_000)}`), true);
  assert.equal(html.includes(`مانده:</strong> ${toman(1_500_000)}`), true);
});

void test("print card shows a thumbnail, a filename badge or «بدون فایل», never «فایل ثبت‌شده»", () => {
  const placement = { code: "", methodId: 1, methodTitle: "گلدوزی", title: "", unitPrice: 10_000 };
  const uploader = { id: "1", name: "مشتری", type: "customer" as const };
  const withFiles: CustomOrderStaffView = {
    ...baseView,
    configurationSnapshot: {
      ...baseView.configurationSnapshot,
      placements: [
        { ...placement, code: "front", title: "جلو" },
        { ...placement, code: "side", title: "کنار" },
        { ...placement, code: "back", title: "پشت" },
      ],
    },
    files: [
      { active: true, filename: "logo.png", id: 1, mimeType: "image/png", placementCode: "front", replacedAt: null, replacementReason: null, uploadedBy: uploader },
      { active: true, filename: "badge.pdf", id: 2, mimeType: "application/pdf", placementCode: "side", replacedAt: null, replacementReason: null, uploadedBy: uploader },
      { active: false, filename: "old.png", id: 3, mimeType: "image/png", placementCode: "back", replacedAt: "2026-12-02T10:00:00.000Z", replacementReason: "کیفیت پایین", uploadedBy: uploader },
    ],
  };
  const html = renderToStaticMarkup(
    <CustomOrderPanelView
      busy={false}
      customOrderId={1}
      filePreviews={{ 1: { contentBase64: "iVBORw0KGgo=", filename: "logo.png", mimeType: "image/png" } }}
      onDownloadFile={noop}
      refusal={null}
      run={noop}
      view={withFiles}
    />,
  );

  assert.equal(html.includes("data:image/png;base64,iVBORw0KGgo="), true);
  assert.equal(html.includes("PDF — <bdi dir=\"ltr\">badge.pdf</bdi>"), true);
  assert.equal(html.includes("بدون فایل"), true);
  assert.equal(html.includes("فایل ثبت‌شده"), false);
  assert.equal(/position:\s*fixed/.test(html), false);
});
