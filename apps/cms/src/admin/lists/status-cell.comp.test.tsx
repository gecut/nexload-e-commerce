import type { ClientConfig, DefaultCellComponentProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider } from "@payloadcms/ui";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { StatusCell } from "./status-cell.comp.client";

const config = { collections: [{ slug: "product-media" }], globals: [], routes: { admin: "/admin" } } as unknown as ClientConfig;

const cell = (cellData: unknown) => renderCard(
  <ConfigProvider config={config}>
    <StatusCell
      {...({
        cellData,
        collectionSlug: "product-media",
        field: { label: "تصویر اصلی", name: "isPrimary", type: "checkbox" },
        link: false,
        rowData: { id: 1 },
      } as DefaultCellComponentProps)}
    />
  </ConfigProvider>,
);

void test("a value has the shape and the colour of a label", () => {
  const html = cell(true);

  assert.equal(textOf(html), "|تصویر اصلی|");
  assert.match(html, /class="status-label status-label--neutral"/u);
});

void test("no value is a dash without the shape of a label", () => {
  const html = cell(false);

  assert.equal(textOf(html), "|—|");
  assert.match(html, /class="status-label--nothing"/u);
});
