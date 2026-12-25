import type { ClientConfig, DefaultCellComponentProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider } from "@payloadcms/ui";

import { renderCard, textOf } from "../../../test/dashboard-fixtures";
import { SmsTemplateCell } from "./sms-template-cell.comp.client";

const config = { collections: [{ slug: "sms-messages" }], globals: [], routes: { admin: "/admin" } } as unknown as ClientConfig;

const cell = (cellData: unknown) => textOf(renderCard(
  <ConfigProvider config={config}>
    <SmsTemplateCell
      {...({
        cellData,
        collectionSlug: "sms-messages",
        field: { name: "template", type: "text" },
        link: false,
        rowData: { id: 1 },
      } as DefaultCellComponentProps)}
    />
  </ConfigProvider>,
));

void test("the kind of a message is a word, and an unknown key stays", () => {
  assert.equal(cell("order-shipped"), "|ارسال سفارش|");
  assert.equal(cell("an-older-message"), "|an-older-message|");
  assert.equal(cell(null), "|—|");
});
