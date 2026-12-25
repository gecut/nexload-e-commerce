import type { CollectionSlug, ServerProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { WindowInfoProvider } from "@payloadcms/ui";
import { captureLogs } from "@repo/observability/testing";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { createStubDatabase } from "../../../test/dashboard-fixtures";
import { DailyLinks } from "./daily-links.comp";

type Hidden = ((args: { user: unknown }) => boolean) | boolean;

type RailSetup = {
  /** Rows by `collection:status`; null makes the count fail. A queue that is not named has none. */
  counts?: Record<string, number | null>;
  hidden?: Partial<Record<CollectionSlug, Hidden>>;
  /** Payload passes neither a user nor permissions. */
  isSignedOut?: boolean;
  path?: string;
  unreadable?: CollectionSlug;
};

const names = {
  customers: "مشتریان",
  "custom-orders": "سفارش اختصاصی",
  inquiries: "پیام‌ها",
  orders: "سفارش‌ها",
  products: "محصولات",
  reviews: "نظرها",
} as const;
const slugs = Object.keys(names) as (keyof typeof names)[];

const router = { prefetch: () => {}, push: () => {}, replace: () => {} } as unknown as AppRouterInstance;

/** The links of the block as a person meets them, from the markup of the server component. */
async function renderLinks({ counts = {}, hidden = {}, isSignedOut = false, path = "/admin", unreadable }: RailSetup) {
  const payload = {
    collections: Object.fromEntries(slugs.map((slug) => [
      slug,
      { config: { admin: { hidden: hidden[slug] ?? false }, labels: { plural: names[slug], singular: names[slug] } } },
    ])),
    count: async ({ collection, where }: { collection: string; where: { status: { equals: string } } }) => {
      const count = counts[`${collection}:${where.status.equals}`] ?? 0;

      if (counts[`${collection}:${where.status.equals}`] === null) throw new Error("table locked");

      return { totalDocs: count };
    },
    db: createStubDatabase(),
  };
  const props = {
    payload,
    permissions: isSignedOut ? undefined : {
      collections: Object.fromEntries(slugs.map((slug) => [slug, { fields: true, read: slug !== unreadable }])),
    },
    user: isSignedOut ? undefined : { collection: "staff", id: 1, role: "employee", status: "active" },
  } as unknown as ServerProps;
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={path}>
        <WindowInfoProvider breakpoints={{}}>{await DailyLinks(props)}</WindowInfoProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );

  return [...html.matchAll(/<a (?<attributes>[^>]*)>(?<content>.*?)<\/a>/gu)].map(({ groups }) => ({
    content: groups?.content ?? "",
    href: /href="(?<href>[^"]*)"/u.exec(groups?.attributes ?? "")?.groups?.href,
    isCurrent: groups?.attributes?.includes('aria-current="page"') ?? false,
    text: (groups?.content ?? "").replace(/<[^>]*>/gu, ""),
  }));
}

const linkTo = (links: Awaited<ReturnType<typeof renderLinks>>, slug: string) => {
  const link = links.find(({ href }) => href === `/admin/collections/${slug}`);

  assert.ok(link, `there is a link to ${slug}`);

  return link;
};

void test("the start page comes first, then the six daily lists in their order", async () => {
  const links = await renderLinks({});

  assert.deepEqual(links.map(({ href, text }) => [text, href]), [
    ["شروع کار", "/admin"],
    ["سفارش‌ها", "/admin/collections/orders"],
    ["سفارش اختصاصی", "/admin/collections/custom-orders"],
    ["نظرها", "/admin/collections/reviews"],
    ["پیام‌ها", "/admin/collections/inquiries"],
    ["محصولات", "/admin/collections/products"],
    ["مشتریان", "/admin/collections/customers"],
  ]);
});

void test("a link carries the sum of its waiting queues, and zero shows nothing", async () => {
  const links = await renderLinks({
    counts: {
      "custom-orders:deposit-paid": 1,
      "custom-orders:ready-to-ship": 1,
      "orders:paid": 2,
      "orders:processing": 3,
    },
  });

  assert.equal(linkTo(links, "orders").text, "سفارش‌ها۵");
  assert.equal(linkTo(links, "custom-orders").text, "سفارش اختصاصی۲");
  assert.equal(linkTo(links, "reviews").text, "نظرها");
  assert.doesNotMatch(linkTo(links, "reviews").content, /rail-count/u);
});

void test("one failed count makes the number of its link unknown, never too small", async () => {
  captureLogs("cms", "trace"); // The count service writes its own line, which its own test reads.

  const links = await renderLinks({ counts: { "orders:paid": 2, "orders:processing": null } });
  const { content, text } = linkTo(links, "orders");
  const help = "تعداد خوانده نشد. فهرست را باز کنید.";

  assert.match(content, new RegExp(`title="${help}"`, "u"));
  assert.match(content, /<span aria-hidden="true">؟<\/span>/u);
  assert.equal(text, `سفارش‌ها؟${help}`);
});

void test("a list that the person may not read or does not see has no link", async () => {
  const hrefs = async (setup: RailSetup) => (await renderLinks(setup)).map(({ href }) => href);
  const customers = "/admin/collections/customers";

  assert.ok(!(await hrefs({ unreadable: "customers" })).includes(customers));
  assert.ok(!(await hrefs({ hidden: { customers: true } })).includes(customers));
  assert.ok(!(await hrefs({ hidden: { customers: () => true } })).includes(customers));
  assert.ok((await hrefs({ hidden: { customers: () => false } })).includes(customers));
});

void test("without a user and permissions only the start page has a link", async () => {
  const links = await renderLinks({ isSignedOut: true });

  assert.deepEqual(links.map(({ href, text }) => [text, href]), [["شروع کار", "/admin"]]);
});

void test("only the link of the open page is the current one", async () => {
  const currentAt = async (path: string) => (
    (await renderLinks({ path })).filter(({ isCurrent }) => isCurrent).map(({ href }) => href)
  );

  assert.deepEqual(await currentAt("/admin"), ["/admin"]);
  assert.deepEqual(await currentAt("/admin/collections/orders"), ["/admin/collections/orders"]);
  assert.deepEqual(await currentAt("/admin/collections/orders/7"), ["/admin/collections/orders"]);
  assert.deepEqual(await currentAt("/admin/collections/orders-archive"), []);
});
