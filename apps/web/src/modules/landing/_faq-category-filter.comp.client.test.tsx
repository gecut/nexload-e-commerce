import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { FaqCategoryFilter } from "./_faq-category-filter.comp.client";

const categories = [
  { id: "all", label: "همه پرسش‌ها" },
  { id: "shipping", label: "ارسال و تحویل" },
  { id: "orders", label: "ثبت و پیگیری" },
];

function render(value: string) {
  return renderToStaticMarkup(
    <FaqCategoryFilter
      categories={categories}
      onChange={() => {}}
      value={value}
    />,
  );
}

test("the category filter references no element it does not render", () => {
  const html = render("shipping");
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const references = [
    ...html.matchAll(/\saria-(?:controls|labelledby|describedby)="([^"]+)"/g),
  ].flatMap((m) => (m[1] ?? "").split(" "));

  for (const reference of references) {
    assert.ok(ids.has(reference), `dangling aria reference ${reference}`);
  }
});

test("the category filter marks only the chosen category as selected", () => {
  const html = render("orders");
  const chosen = [
    ...html.matchAll(
      /<(?:button|div)[^>]*aria-(?:checked|pressed|selected)="true"[^>]*>([^<]*)/g,
    ),
  ];

  assert.equal(chosen.length, 1);
  assert.match(
    html,
    /aria-(?:checked|pressed|selected)="true"[^>]*>ثبت و پیگیری/,
  );
});
