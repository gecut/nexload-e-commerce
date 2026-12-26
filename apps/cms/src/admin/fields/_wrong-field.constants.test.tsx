import type { ClientConfig, FormState } from "payload";
import type { ComponentProps } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { ConfigProvider, Form, ServerFunctionsProvider, UploadHandlersProvider } from "@payloadcms/ui";

import { JalaliDateFieldComponent } from "@nexload-sdk/payload-fields/admin/jalali-date-field";
import { MoneyFieldComponent } from "@nexload-sdk/payload-fields/admin/money-field";

import { renderCard } from "../../../test/dashboard-fixtures";
import { WRONG_FIELD_SENTENCE } from "./_wrong-field.constants";

type Element = { getAttribute: (name: string) => null | string };
/** The HTML parser of Bun, which runs the tests. It knows the selectors of CSS. */
type Parser = new () => {
  on: (selector: string, handlers: { element: (element: Element) => void }) => { transform: (html: string) => string };
};

const config = { collections: [], globals: [], routes: { admin: "/admin", api: "/api" } } as unknown as ClientConfig;
const dateProps = {
  appearance: "dayOnly",
  display: {},
  field: { name: "endsAt", type: "date" },
  path: "endsAt",
} as ComponentProps<typeof JalaliDateFieldComponent>;
const amountProps = {
  currency: { code: "IRT", fractionDigits: 0, label: "تومان" },
  field: { name: "price", type: "number" },
  path: "price",
} as unknown as ComponentProps<typeof MoneyFieldComponent>;

/** Both fields as the package draws them in a form that holds these values. */
const drawn = (values: { endsAt: unknown; price: unknown }) => renderCard(
  <ConfigProvider config={config}>
    <ServerFunctionsProvider serverFunction={() => Promise.resolve({})}>
      <UploadHandlersProvider>
        <Form initialState={Object.fromEntries(Object.entries(values).map(([path, value]) => [path, { value }])) as FormState}>
          <MoneyFieldComponent {...amountProps} />
          <JalaliDateFieldComponent {...dateProps} />
        </Form>
      </UploadHandlersProvider>
    </ServerFunctionsProvider>
  </ConfigProvider>,
);

function sentencesIn(html: string): (null | string)[] {
  const Rewriter = Reflect.get(globalThis, "HTMLRewriter") as Parser;
  const found: (null | string)[] = [];

  new Rewriter().on(WRONG_FIELD_SENTENCE, {
    element: (element) => {
      found.push(element.getAttribute("id") ?? element.getAttribute("class"));
    },
  }).transform(html);

  return found;
}

// What the package stores in the form for an entry that it cannot read.
const UNREADABLE = "ناخوانا";

void test("the sentence of an amount and of a date that nobody can read is found", () => {
  assert.deepEqual(sentencesIn(drawn({ endsAt: UNREADABLE, price: UNREADABLE })), ["field-price-unreadable", "field-endsAt-invalid"]);
});

void test("a readable amount and date have none", () => {
  assert.deepEqual(sentencesIn(drawn({ endsAt: "2026-12-24T08:30:00.000Z", price: 125_000 })), []);
});

void test("the sentence of Payload is found, too", () => {
  assert.deepEqual(sentencesIn('<div class="field-type"><div class="field-error tooltip">لازم است</div></div>'), ["field-error tooltip"]);
});
