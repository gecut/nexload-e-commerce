import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { radioInputs } from "@/shared/lib";

import type { ReturnOptions } from "./_api.types";

import { ReturnItemChoice, type ReturnItemChoiceProps } from "./_return-item-choice.comp.client";

const item = (id: number, title: string): ReturnOptions["items"][number] => ({
  id,
  refusal: null,
  returnableQuantity: 1,
  title,
  variantTitle: "",
});

const render = (props: Partial<ReturnItemChoiceProps>) =>
  renderToStaticMarkup(
    <ReturnItemChoice
      error={undefined}
      isAsked
      isDisabled={false}
      items={[item(5, "شال")]}
      onChange={() => undefined}
      refusedItems={[]}
      value=""
      {...props}
    />,
  );

test("a single item that is not chosen yet is a choice, and says when it is missing", () => {
  const html = render({ error: "کالایی را که می‌خواهید بازگردانید انتخاب کنید." });

  assert.equal(radioInputs(html).length, 1);
  assert.match(html, /کدام کالا را بازمی‌گردانید؟/);
  assert.match(html, /کالایی را که می‌خواهید بازگردانید انتخاب کنید\./);
});

test("a single item that is chosen already is stated", () => {
  const html = render({ isAsked: false, value: "5" });

  assert.equal(radioInputs(html).length, 0);
  assert.match(html, /شال/);
});

test("the keyboard reaches the choice before anything is chosen", () => {
  const html = render({ items: [item(4, "کلاه"), item(5, "شال")] });

  assert.deepEqual(radioInputs(html).map((input) => /tabindex="0"/i.test(input)), [true, true]);
});
