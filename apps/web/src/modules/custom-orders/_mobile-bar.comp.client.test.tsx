import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { PricedQuote } from "./_estimate.util";

import { CustomOrderMobileBar } from "./_mobile-bar.comp.client";

const quote = { depositAmount: 22_567_500, orderTotal: 75_225_000 } as PricedQuote;

function render(estimate: Parameters<typeof CustomOrderMobileBar>[0]["estimate"]) {
  return renderToStaticMarkup(
    <CustomOrderMobileBar action={null} depositRateBasisPoints={3_000} estimate={estimate} onReachTier={() => {}} stage="matrix" />,
  );
}

test("the estimate button has a clean name before a quote", () => {
  const html = render({ kind: "unpriced", minimumOrderQuantity: 100 });

  assert.match(html, /aria-label="نمایش برآورد قیمت"/);
  assert.doesNotMatch(html, /aria-label="،/);
});

test("the estimate button names both amounts once a quote exists, and the amounts can wrap", () => {
  const html = render({ boltSavings: [], kind: "quote", quote, tierSaving: null, unitPrice: null });

  assert.match(html, /aria-label="برآورد قیمت: جمع ۷۵٬۲۲۵٬۰۰۰ تومان، بیعانه ۲۲٬۵۶۷٬۵۰۰ تومان"/);
  assert.match(html, /flex-wrap/);
  assert.doesNotMatch(html, /\btruncate\b/);
});

test("the bar is the shell's last row, not a floating layer", () => {
  const html = render({ kind: "unpriced", minimumOrderQuantity: 100 });
  const classes = (/^<div class="([^"]*)"/u.exec(html)?.[1] ?? "").split(" ");

  assert.ok(classes.includes("shrink-0"));
  assert.ok(classes.includes("lg:hidden"));
  assert.ok(!classes.includes("fixed"));
});
