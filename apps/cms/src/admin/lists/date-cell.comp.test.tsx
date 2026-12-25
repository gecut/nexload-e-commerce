import type { ClientConfig, DefaultCellComponentProps } from "payload";
import type { ComponentType } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider } from "@payloadcms/ui";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { AmountCell } from "./amount-cell.comp.client";
import { DateCell } from "./date-cell.comp.client";

const config = { collections: [{ slug: "notifications" }], globals: [], routes: { admin: "/admin" } } as unknown as ClientConfig;

const cell = (Cell: unknown, name: string, cellData: unknown) => {
  const Shown = Cell as ComponentType<DefaultCellComponentProps>;

  const props = {
    cellData,
    collectionSlug: "notifications",
    display: { dateStyle: "medium", digits: "persian", timeStyle: "short", timeZone: "Asia/Tehran" },
    field: { name, type: "date" },
    link: false,
    rowData: { id: 1, [name]: cellData },
  } as unknown as DefaultCellComponentProps;

  return renderCard(<ConfigProvider config={config}><Shown {...props} /></ConfigProvider>);
};

void test("a date is shown on the Tehran clock and has no mark", () => {
  const html = cell(DateCell, "readAt", "2026-08-30T12:00:00.000Z");

  assert.equal(textOf(html), "|۸ شهریور ۱۴۰۵، ۱۵:۳۰|");
  assert.doesNotMatch(html, /no-value/u);
});

void test("no date and no amount are a dash that the theme can leave out on a card", () => {
  for (const html of [cell(DateCell, "readAt", null), cell(DateCell, "readAt", undefined), cell(AmountCell, "freeAbove", null)]) {
    assert.equal(textOf(html), "|—|");
    assert.match(html, /class="no-value"/u);
  }
});
