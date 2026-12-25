import type { DefaultCellComponentProps, GroupFieldClient } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { textOf } from "../../../test/dashboard-fixtures";
import { BuyerCell } from "./buyer-cell.comp.client";

const cell = (cellData: unknown) => renderToStaticMarkup(
  <BuyerCell
    {...({
      cellData,
      collectionSlug: "orders",
      field: { fields: [], name: "customerSnapshot", type: "group" },
      rowData: { id: 1 },
    } as DefaultCellComponentProps<GroupFieldClient>)}
  />,
);

void test("the buyer is the name and the mobile, and the mobile is read from left to right", () => {
  const html = cell({ firstName: "مریم", lastName: "احمدی", phone: "+989121234567" });

  assert.equal(textOf(html), "|مریم احمدی|0912 123 4567|");
  assert.match(html, /<(\w+)[^>]* dir="ltr"[^>]*>0912 123 4567<\/\1>/u);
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
