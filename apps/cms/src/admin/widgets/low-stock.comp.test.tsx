import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { createWidgetProps, linksOf, renderCard } from "../../../test/dashboard-fixtures";
import { readLowStock } from "./_low-stock.service";
import { LowStockWidget } from "./low-stock.comp";

type OwnRequest = { query?: { depth?: number } };

const variantOf = (id: number, title: string, stockQuantity: number) => ({
  id,
  product: { id: 900 + id, title: "کلاه نقاب‌دار" },
  stockQuantity,
  title,
});

const shopWith = (docs: object[], setting: object = {}) => ({
  find: async () => ({ docs }),
  findGlobal: async () => setting,
});

void test("on the first day nothing is low, and the limit is the one the shop ships with", async () => {
  const { req } = createWidgetProps("employee", shopWith([]));

  assert.deepEqual(await readLowStock(req), { rows: [], threshold: 5 });
});

void test("reading the limit and the models leaves the request of the widget as it was", async () => {
  const calls: { overrideAccess?: boolean; req?: unknown; user?: unknown }[] = [];
  const { req } = createWidgetProps("employee", {
    find: async (call: (typeof calls)[number]) => {
      calls.push(call);

      return { docs: [] };
    },
    // Payload writes the depth of a call into the request it gets.
    findGlobal: async (call: { req: OwnRequest }) => {
      call.req.query = { ...call.req.query, depth: 0 };

      return {};
    },
  });
  const before = { ...req };

  await readLowStock(req);

  assert.deepEqual({ ...req }, before);

  const [call, ...rest] = calls;

  assert.equal(rest.length, 0);
  assert.equal(call?.req, undefined);
  // With the rights of the person who looks.
  assert.equal(call?.overrideAccess, false);
  assert.equal(call.user, req.user);
});

void test("a row names product, model and stock and opens the model; the link opens the same rows as a list", async () => {
  const shop = shopWith([variantOf(1, "مشکی", 0), variantOf(2, "کرم", 2)], { inventory: { lowStockThreshold: 3 } });
  const html = renderCard(await LowStockWidget(createWidgetProps("employee", shop)));

  assert.match(html, /<h2[^>]*>موجودی رو به پایان<\/h2>/u);
  assert.deepEqual(linksOf(html).map(({ href, text }) => ({ href: href?.replaceAll("&amp;", "&"), text })), [
    { href: "/admin/collections/product-variants/1", text: "کلاه نقاب‌دار مشکی ناموجود" },
    { href: "/admin/collections/product-variants/2", text: "کلاه نقاب‌دار کرم ۲ عدد" },
    {
      href: "/admin/collections/product-variants"
        + "?where[active][equals]=true&where[product.status][equals]=published&where[stockQuantity][less_than_equal]=3",
      text: "همه مدل‌های رو به پایان",
    },
  ]);
});

void test("without a low model the card says so and offers no empty list", async () => {
  const html = renderCard(await LowStockWidget(createWidgetProps("admin", shopWith([]))));

  assert.ok(html.includes("موجودی هیچ کالایی رو به پایان نیست."));
  assert.deepEqual(linksOf(html), []);
});

void test("a failed read leaves the title and one sentence, and one log line", async () => {
  const capture = captureLogs("cms", "trace");
  const shop = { ...shopWith([]), find: () => Promise.reject(new Error("table locked")) };
  const html = renderCard(await LowStockWidget(createWidgetProps("employee", shop)));

  assert.equal(
    html.replace(/<[^>]*>/gu, "|").replace(/\|+/gu, "|"),
    "|موجودی رو به پایان|این بخش خوانده نشد. صفحه را دوباره باز کنید.|",
  );
  assert.deepEqual(capture.records().map(({ event, widget }) => [event, widget]), [
    ["admin.widget.failed", "low-stock"],
  ]);
});

void test("a model without its product fails the card instead of showing a row without a name", async () => {
  const { req } = createWidgetProps("employee", shopWith([{ ...variantOf(1, "مشکی", 0), product: 901 }]));

  await assert.rejects(readLowStock(req), /VARIANT_PRODUCT_NOT_READ/u);
});

void test("a person who may not read the models gets no card, no read and no log line", async () => {
  const capture = captureLogs("cms", "trace");
  const shop = { find: () => assert.fail("read the models"), findGlobal: () => assert.fail("read the limit") };
  const props = { ...createWidgetProps("employee", shop), permissions: { collections: {} } };

  assert.equal(await LowStockWidget(props), null);
  assert.equal(capture.lines.length, 0);
});
