import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { FormCheckbox } from "./form-checkbox.comp.client";
import { FormField } from "./form-field.comp.client";
import { FormInput, FormNumberInput } from "./form-input.comp.client";
import { FormSelect } from "./form-select.comp.client";
import { FormTextArea } from "./form-text-area.comp.client";
import { SubmitButton } from "./submit-button.comp.client";

type FieldSlots = {
  description?: string;
  error?: string;
  isRequired?: boolean;
};

function renderField(props: FieldSlots) {
  return renderToStaticMarkup(
    <FormField label="کد تخفیف" {...props}>
      <FormInput />
    </FormField>,
  );
}

function describedBy(html: string) {
  const ids = /<input[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1];

  assert.ok(ids, "the input has aria-describedby");

  return ids.split(" ");
}

test("a field binds its hint to the input", () => {
  const html = renderField({ description: "حروف لاتین" });
  const ids = describedBy(html);

  assert.ok(
    ids.some((id) => new RegExp(`id="${id}"[^>]*>حروف لاتین<`).test(html)),
  );
});

test("a field with an error is invalid and binds the error text", () => {
  const html = renderField({ error: "کد معتبر نیست" });
  const ids = describedBy(html);

  assert.match(html, /<input[^>]*aria-invalid="true"/);
  assert.ok(
    ids.some((id) =>
      new RegExp(`id="${id}"[^>]*>[^<]*کد معتبر نیست`).test(html),
    ),
  );
});

test("a required field shows a hidden star and a spoken required word", () => {
  const html = renderField({ isRequired: true });

  assert.match(html, /<span aria-hidden="true"[^>]*>\*<\/span>/);
  assert.match(html, /<span class="sr-only">الزامی<\/span>/);
});

test("an optional field shows no required mark", () => {
  assert.doesNotMatch(renderField({}), /الزامی/);
});

test("a number input keeps its digits left to right and asks for a numeric keyboard", () => {
  const html = renderToStaticMarkup(<FormNumberInput aria-label="تعداد" />);

  assert.match(html, /<input[^>]*dir="ltr"/);
  assert.match(html, /<input[^>]*inputMode="numeric"/);
});

test("a checkbox and a select share the label, hint and required mark", () => {
  const checkbox = renderToStaticMarkup(
    <FormCheckbox description="پیش‌فرض" isRequired label="نشانی اصلی" />,
  );
  const select = renderToStaticMarkup(
    <FormSelect
      isRequired
      label="رنگ"
      options={[{ id: "red", label: "قرمز" }]}
    />,
  );

  for (const html of [checkbox, select])
    assert.match(html, /<span class="sr-only">الزامی<\/span>/);
  assert.match(checkbox, /پیش‌فرض/);
});

test("a FormTextArea min-height from the caller replaces the default one", () => {
  const html = renderToStaticMarkup(
    <FormTextArea aria-label="دلیل لغو" className="min-h-24" />,
  );
  const textarea = /<textarea[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(textarea, /\bmin-h-24\b/);
  assert.doesNotMatch(textarea, /\bmin-h-32\b/);
});

test("a pending submit button takes no press and keeps its focus", () => {
  const html = renderToStaticMarkup(
    <SubmitButton isDisabled={false} isPending pendingLabel="در حال ارسال…">
      ارسال
    </SubmitButton>,
  );
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? "";

  assert.match(button, /aria-disabled="true"/);
  assert.doesNotMatch(button, /\sdisabled(="")?[\s/>]/);
  assert.match(html, /در حال ارسال…/);
});
