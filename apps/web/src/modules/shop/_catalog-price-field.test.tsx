import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { PersianLocaleProvider } from "@/shared/ui/persian-locale-provider";

import { CatalogPriceField } from "./_catalog-price-field";

function inputValue(html: string, label: string) {
  const input = html.match(new RegExp(`<input[^>]*aria-label="${label}"[^>]*>`))?.[0];

  return input?.match(/\svalue="([^"]*)"/)?.[1];
}

test("the price inputs show the applied range from props", () => {
  const html = renderToStaticMarkup(
    <CatalogPriceField
      maximumAvailablePrice={900_000}
      maximumPrice={500_000}
      minimumAvailablePrice={100_000}
      minimumPrice={300_000}
    />,
  );

  assert.equal(inputValue(html, "حداقل قیمت به تومان"), "300000");
  assert.equal(inputValue(html, "حداکثر قیمت به تومان"), "500000");
});

test("an open range leaves the price inputs empty", () => {
  const html = renderToStaticMarkup(
    <CatalogPriceField
      maximumAvailablePrice={900_000}
      maximumPrice={null}
      minimumAvailablePrice={100_000}
      minimumPrice={null}
    />,
  );

  assert.equal(inputValue(html, "حداقل قیمت به تومان"), "");
  assert.equal(inputValue(html, "حداکثر قیمت به تومان"), "");
});

test("the slider reads Persian digits from the storefront locale provider, not a local one", () => {
  const html = renderToStaticMarkup(
    <PersianLocaleProvider>
      <CatalogPriceField
        maximumAvailablePrice={900_000}
        maximumPrice={500_000}
        minimumAvailablePrice={100_000}
        minimumPrice={300_000}
      />
    </PersianLocaleProvider>,
  );

  assert.match(html, /aria-valuetext="۳۰۰٬۰۰۰"/);
  assert.match(html, /aria-valuetext="۵۰۰٬۰۰۰"/);
});
