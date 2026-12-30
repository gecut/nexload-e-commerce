import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { BlogCategoryStep, BlogSearch } from "./_filters.comp";

const categories = [
  { slug: "hats", title: "کلاه" },
  { slug: "care tips", title: "نگهداری" },
];

function links(html: string): string[] {
  return html.match(/<a[^>]*>/g) ?? [];
}

test("each category links to its filter, and only the active one has aria-current", () => {
  const html = renderToStaticMarkup(
    <BlogCategoryStep activeCategory="hats" categories={categories} />,
  );
  const anchors = links(html);

  assert.ok(anchors.some((link) => link.includes('href="/blogs"')));
  assert.ok(
    anchors.some((link) => link.includes('href="/blogs/results?category=care+tips"')),
  );
  const current = anchors.filter((link) =>
    link.includes('aria-current="true"'),
  );

  assert.equal(current.length, 1);
  assert.match(current[0] ?? "", /href="\/blogs\/results\?category=hats"/);
  for (const link of anchors)
    assert.match(link, /class="[^"]*\bmin-h-control-sm\b/);
});

test("the all link is current when no category is chosen", () => {
  const html = renderToStaticMarkup(
    <BlogCategoryStep categories={categories} />,
  );
  const current = links(html).filter((link) =>
    link.includes('aria-current="true"'),
  );

  assert.equal(current.length, 1);
  assert.match(current[0] ?? "", /href="\/blogs"/);
});

test("the category links are named by the step's question", () => {
  const html = renderToStaticMarkup(
    <BlogCategoryStep categories={categories} />,
  );

  assert.match(html, /id="blog-category-label"[^>]*>درباره چه چیزی بخوانید؟</);
  assert.match(html, /<nav aria-labelledby="blog-category-label"/);
});

test("no category list is rendered without categories", () => {
  const html = renderToStaticMarkup(<BlogCategoryStep categories={[]} />);

  assert.equal(html, "");
});

test("the search is a GET form to the results with the q field and its current value", () => {
  const html = renderToStaticMarkup(<BlogSearch query="نمد" />);
  const form = /<form[^>]*>/.exec(html)?.[0] ?? "";
  const inputs = html.match(/<input[^>]*>/g) ?? [];

  assert.match(form, /role="search"/);
  assert.match(form, /action="\/blogs\/results"/);
  assert.match(form, /method="get"/);
  const [input] = inputs;

  assert.equal(inputs.length, 1);
  assert.ok(input);
  assert.match(input, /name="q"/);
  assert.match(input, /value="نمد"/);
});

test("the search keeps the active category in a hidden field", () => {
  const html = renderToStaticMarkup(<BlogSearch activeCategory="hats" />);
  const hidden = (html.match(/<input[^>]*>/g) ?? []).filter((input) =>
    input.includes('type="hidden"'),
  );

  assert.equal(hidden.length, 1);
  assert.match(hidden[0] ?? "", /name="category"/);
  assert.match(hidden[0] ?? "", /value="hats"/);
});
