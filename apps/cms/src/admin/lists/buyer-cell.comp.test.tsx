import type { ClientConfig, DefaultCellComponentProps, GroupFieldClient } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider } from "@payloadcms/ui";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { BuyerCell } from "./buyer-cell.comp.client";

const config = { collections: [{ slug: "orders" }], globals: [], routes: { admin: "/admin" } } as unknown as ClientConfig;

const cell = (cellData: unknown) => renderCard(
  <ConfigProvider config={config}>
    <BuyerCell
      {...({
        cellData,
        collectionSlug: "orders",
        field: { fields: [], name: "customerSnapshot", type: "group" },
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
