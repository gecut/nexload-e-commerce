import type { ClientConfig, DefaultCellComponentProps, GroupFieldClient } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider } from "@payloadcms/ui";

import { linksOf, renderCard, textOf } from "../../../test/dashboard-fixtures";
import { BuyerCell } from "./buyer-cell.comp.client";

const config = { collections: [{ slug: "orders" }], globals: [], routes: { admin: "/admin" } } as unknown as ClientConfig;

const cell = (cellData: unknown, { link = false } = {}) => renderCard(
  <ConfigProvider config={config}>
    <BuyerCell
      {...({
        cellData,
        collectionSlug: "orders",
        field: { fields: [], name: "customerSnapshot", type: "group" },
        link,
        rowData: { id: 1 },
      } as DefaultCellComponentProps<GroupFieldClient>)}
    />
  </ConfigProvider>,
);

/** A mobile stands alone in an element that is read from left to right, whatever element prints it. */
const mobileFromLeftToRight = /<\w+[^>]* dir="ltr"[^>]*>(?:<\w+[^>]*>)*0912 123 4567<\//u;

void test("the buyer is the name and the mobile, and the mobile is read from left to right", () => {
  const html = cell({ firstName: "مریم", lastName: "احمدی", phone: "+989121234567" });

  assert.equal(textOf(html), "|مریم احمدی|0912 123 4567|");
  assert.match(html, mobileFromLeftToRight);
});

void test("a buyer without a name has only the mobile, and one without a mobile only the name", () => {
  assert.equal(textOf(cell({ firstName: null, lastName: null, phone: "+989121234567" })), "|0912 123 4567|");
  assert.equal(textOf(cell({ firstName: "مریم", lastName: null, phone: null })), "|مریم|");
});

void test("a mobile in another form stays as it is stored", () => {
  assert.equal(textOf(cell({ firstName: null, lastName: null, phone: "+4915112345678" })), "|+4915112345678|");
});

void test("no buyer is a dash", () => {
  assert.equal(textOf(cell(null)), "|—|");
  assert.equal(textOf(cell({ firstName: null, lastName: null, phone: null })), "|—|");
});

void test("in front of the row the name is the one link, and the mobile stands beside it", () => {
  const html = cell({ firstName: "مریم", lastName: "احمدی", phone: "+989121234567" }, { link: true });

  assert.deepEqual(linksOf(html), [{ href: "/admin/collections/orders/1", text: "مریم احمدی" }]);
  assert.equal(textOf(html), "|مریم احمدی|0912 123 4567|");
  assert.match(html, mobileFromLeftToRight);
});

void test("in front of the row a buyer without a name has the mobile as the link, read from left to right", () => {
  const html = cell({ firstName: null, lastName: null, phone: "+989121234567" }, { link: true });

  assert.deepEqual(linksOf(html), [{ href: "/admin/collections/orders/1", text: "0912 123 4567" }]);
  assert.equal(textOf(html), "|0912 123 4567|");
  assert.match(html, mobileFromLeftToRight);
});
