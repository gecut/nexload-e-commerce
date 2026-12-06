import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ContactForm } from "./contact-form.comp.client";

test("the subject field starts with the subject from the link", () => {
  const markup = renderToStaticMarkup(
    <ContactForm initialSubject="درخواست سفارش اختصاصی" />,
  );

  assert.match(markup, /value="درخواست سفارش اختصاصی"/);
});

test("the subject field starts empty without a subject", () => {
  const markup = renderToStaticMarkup(<ContactForm initialSubject="" />);

  assert.doesNotMatch(markup, /value="درخواست/);
});
