import type { ClientField, CollectionSlug } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { statusCellView } from "./_status-cell.util";

const status = {
  name: "status",
  type: "select",
  options: [{ label: "پرداخت‌شده", value: "paid" }, "raw"],
} as ClientField;
const checkbox = (name: string) => ({ name, type: "checkbox" }) as ClientField;
const view = (field: ClientField, cellData: unknown, collectionSlug: CollectionSlug = "orders") => (
  statusCellView({ cellData, collectionSlug, field })
);

test("a status shows the words of its option and the colour of its collection", () => {
  assert.deepEqual(view(status, "paid"), { text: "پرداخت‌شده", tone: "waiting" });
  assert.deepEqual(view(status, "paid", "order-refunds"), { text: "پرداخت‌شده", tone: "success" });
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

test("the address that a customer uses first says so, and no other one does", () => {
  assert.deepEqual(view(checkbox("isDefault"), true, "addresses"), { text: "نشانی پیش‌فرض", tone: "neutral" });
  assert.deepEqual(view(checkbox("isDefault"), false, "addresses"), { text: "—", tone: "neutral" });
  assert.deepEqual(view(checkbox("isPrimary"), true, "product-media"), { text: "تصویر اصلی", tone: "neutral" });
  assert.deepEqual(view(checkbox("isPrimary"), false, "product-media"), { text: "—", tone: "neutral" });
});
