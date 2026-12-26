import type { ClientField, CollectionSlug } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { statusCellView } from "./_status-cell.util";

const status = {
  name: "status",
  type: "select",
  options: [{ label: "پرداخت‌شده", value: "paid" }, "raw"],
} as ClientField;
const checkbox = (name: string, label?: string) => ({ label, name, type: "checkbox" }) as ClientField;
const view = (field: ClientField, cellData: unknown, collectionSlug: CollectionSlug = "orders") => (
  statusCellView({ cellData, collectionSlug, field })
);

test("a status shows the words of its option and the colour of its collection", () => {
  assert.deepEqual(view(status, "paid"), { text: "پرداخت‌شده", tone: "waiting" });
  assert.deepEqual(view(status, "paid", "order-refunds"), { text: "پرداخت‌شده", tone: "success" });
});

test("the result of a gateway check has the colours of a payment", () => {
  assert.equal(view(status, "succeeded", "payment-verifications").tone, "success");
  assert.equal(view(status, "failed", "payment-verifications").tone, "danger");
});

test("an account that is open has the colour of a switch that is on, and an open cart has none", () => {
  for (const [collection, tone] of [["customers", "success"], ["staff", "success"], ["carts", "neutral"]] as const) {
    assert.equal(view(status, "active", collection).tone, tone, collection);
  }
  for (const closed of ["locked", "inactive"]) assert.equal(view(status, closed, "customers").tone, "neutral", closed);
});

test("a status without words prints itself, and nothing is a dash", () => {
  assert.deepEqual(view(status, "raw"), { text: "raw", tone: "neutral" });
  assert.deepEqual(view(status, "unknown"), { text: "unknown", tone: "neutral" });
  assert.deepEqual(view(status, null), { text: "—", tone: "neutral" });
  assert.deepEqual(view(status, undefined), { text: "—", tone: "neutral" });
});

test("a switch says whether the entry is on", () => {
  for (const name of ["active", "isActive", "isEnabled"]) {
    assert.deepEqual(view(checkbox(name), true), { text: "فعال", tone: "success" }, name);
    assert.deepEqual(view(checkbox(name), false), { text: "غیرفعال", tone: "neutral" }, name);
  }
  assert.deepEqual(view(checkbox("published"), true), { text: "منتشرشده", tone: "success" });
  assert.deepEqual(view(checkbox("published"), false), { text: "پیش‌نویس", tone: "neutral" });
  assert.deepEqual(view(checkbox("showOnHome"), true), { text: "در صفحه اصلی", tone: "neutral" });
  assert.deepEqual(view(checkbox("showOnHome"), false), { text: "—", tone: "neutral" });
});

test("every other checkbox says its own label when it is on, and nothing when it is off", () => {
  const ownLabel = (name: string, label: string, value: unknown) => view(checkbox(name, label), value, "reviews");

  for (const [name, label] of [
    ["isDefault", "نشانی پیش‌فرض"],
    ["isPrimary", "تصویر اصلی"],
    ["verifiedPurchase", "این محصول را خریده است"],
    ["hasCredentials", "اطلاعات اتصال ثبت شده"],
  ] as const) {
    assert.deepEqual(ownLabel(name, label, true), { text: label, tone: "neutral" });
    for (const value of [false, null, undefined]) assert.deepEqual(ownLabel(name, label, value), { text: "—", tone: "neutral" });
  }
});
