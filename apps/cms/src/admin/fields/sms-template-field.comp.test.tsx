import type { ClientConfig, FormState, TextFieldClientProps } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider, Form, ServerFunctionsProvider, UploadHandlersProvider } from "@payloadcms/ui";

import { renderCard } from "../../../test/dashboard-fixtures";
import { SmsTemplateField } from "./sms-template-field.comp.client";

const config = { collections: [], globals: [], routes: { admin: "/admin", api: "/api" } } as unknown as ClientConfig;
const props = {
  field: { admin: { className: "field-stored" }, label: "نوع پیامک", name: "template", type: "text" },
  path: "template",
} as TextFieldClientProps;

const input = (value: string) => /<input[^>]*>/u.exec(renderCard(
  <ConfigProvider config={config}>
    <ServerFunctionsProvider serverFunction={() => Promise.resolve({})}>
      <UploadHandlersProvider>
        <Form initialState={{ template: { value } } as FormState}>
          <SmsTemplateField {...props} />
        </Form>
      </UploadHandlersProvider>
    </ServerFunctionsProvider>
  </ConfigProvider>,
))?.[0] ?? "";

void test("the form shows the word of the message, and nobody can change it", () => {
  assert.match(input("order-shipped"), /value="ارسال سفارش"/u);
  assert.match(input("order-shipped"), /disabled=""|readOnly=""/u);
  assert.match(input("an-older-message"), /value="an-older-message"/u);
});
