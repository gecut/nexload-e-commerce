import type { ServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import { listUrl } from "@/admin/work-queues/list-url.util";

import { createWidgetProps, linksOf, renderCard, textOf, tonesOf } from "../../../test/dashboard-fixtures";
import { StartPageHeader } from "./header.comp";

const RESULTS = "نتیجه جست‌وجو";
const NOTHING_FOUND = "چیزی پیدا نشد. شماره یا نام را کامل بنویسید.";
const TOP = "|شروع کار|کارهایی که منتظر شماست، به ترتیب اهمیت.|جست‌وجو|";

/** The header at this address, in a shop with these counts. `null`: the count fails. */
async function headerWith(searchParams: ServerProps["searchParams"], counts: Record<string, null | number> = {}) {
  const { permissions, req, user } = createWidgetProps("employee", {
    count: async ({ collection }: { collection: string }) => {
      const count = counts[collection];

      if (count === null) throw new Error("table locked");

      return { totalDocs: count ?? 0 };
    },
  });

  return renderCard(await StartPageHeader({
    payload: req.payload, permissions, searchParams, user,
  } as unknown as ServerProps));
}

/** The attributes of the only element with this tag. */
function attributesOf(html: string, tag: string): Record<string, string> {
  const [element, ...rest] = [...html.matchAll(new RegExp(`<${tag} (?<attributes>[^>]*)>`, "gu"))];

  assert.ok(element);
  assert.equal(rest.length, 0);

  return Object.fromEntries(
    [...(element.groups?.attributes ?? "").matchAll(/(?<name>[\w-]+)="(?<value>[^"]*)"/gu)]
      .map(({ groups }) => [groups?.name ?? "", groups?.value ?? ""]),
  );
}

void test("without a search there is one title and a form that works without JavaScript, but no result", async () => {
  for (const searchParams of [undefined, {}, { search: "" }]) {
    const html = await headerWith(searchParams, { orders: 3 });

    assert.equal(textOf(html), TOP);
    assert.equal(html.match(/<h1/gu)?.length, 1);
    // The bar of the panel is the one banner of the page. A `header` here would be a second one.
    assert.ok(!html.includes("<header"));

    const form = attributesOf(html, "form");
    const field = attributesOf(html, "input");

    assert.equal(form.action, "/admin");
    assert.equal(form.method?.toUpperCase(), "GET");
    assert.equal(field.name, "search");
    assert.equal(field.value ?? "", "");
    assert.equal(field["aria-label"], "جست‌وجو");
    assert.equal(field.placeholder, "شماره سفارش، موبایل یا نام مشتری");
    assert.equal(attributesOf(html, "button").type, "submit");
  }
});

void test("each collection with a match has a row that opens its list with the same search", async () => {
  captureLogs("cms");
  const text = "مریم احمدی";
  const html = await headerWith({ search: text }, { "custom-orders": 0, customers: null, inquiries: 1, orders: 2 });

  assert.equal(attributesOf(html, "input").value, text);
  assert.ok(textOf(html).startsWith(`${TOP}${RESULTS}|`));
  assert.deepEqual(linksOf(html), [
    { href: listUrl("orders", undefined, text), text: "۲ سفارش" },
    { href: listUrl("customers", undefined, text), text: "؟ مشتری تعداد خوانده نشد. فهرست را باز کنید." },
    { href: listUrl("inquiries", undefined, text), text: "۱ پیام" },
  ]);
  // Orange is only for work that waits, and a match is none.
  assert.deepEqual(tonesOf(html), ["neutral", "neutral", "neutral"]);
});

void test("the row of a custom order has its own name", async () => {
  const html = await headerWith({ search: "NXC" }, { "custom-orders": 1_200 });

  assert.deepEqual(linksOf(html).map(({ text }) => text), ["۱٬۲۰۰ سفارش اختصاصی"]);
});

void test("a search without a word or without a match says that nothing was found", async () => {
  for (const [search, counts] of [["%", { orders: 3 }], ["   ", { orders: 3 }], ["مریم", {}]] as const) {
    const html = await headerWith({ search }, counts);

    assert.equal(textOf(html), `${TOP}${RESULTS}|${NOTHING_FOUND}|`);
    assert.equal(attributesOf(html, "input").value, search);
  }
});

void test("of two searches in the address the first one counts", async () => {
  const html = await headerWith({ search: ["مریم", "علی"] }, { orders: 1 });

  assert.equal(attributesOf(html, "input").value, "مریم");
  assert.deepEqual(linksOf(html).map(({ href }) => href), [listUrl("orders", undefined, "مریم")]);
});
