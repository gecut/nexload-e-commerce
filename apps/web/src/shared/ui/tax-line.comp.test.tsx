import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { TaxLine } from "./tax-line.comp";

test("the tax line is hidden when no tax applies", () => {
  const html = renderToStaticMarkup(
    <dl>
      <TaxLine taxAmount={0} taxIncludedInPrices={false} />
    </dl>,
  );

  assert.equal(html, "<dl></dl>");
});

test("the tax line shows the amount and the included note", () => {
  const included = renderToStaticMarkup(
    <TaxLine taxAmount={90_000} taxIncludedInPrices />,
  );
  const added = renderToStaticMarkup(
    <TaxLine taxAmount={90_000} taxIncludedInPrices={false} />,
  );

  assert.ok(included.includes("مالیات بر ارزش افزوده"));
  assert.ok(included.includes("در قیمت‌ها لحاظ شده است"));
  assert.ok(included.includes("۹۰٬۰۰۰"));
  assert.ok(added.includes("مالیات بر ارزش افزوده"));
  assert.ok(!added.includes("در قیمت‌ها لحاظ شده است"));
});
