import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { OrderPayAction } from "./_pay-action.comp";

function render(error: null | string) {
  return renderToStaticMarkup(
    <OrderPayAction
      error={error}
      isPending={false}
      onPay={() => undefined}
    />,
  );
}

test("the place of the refusal is on the page before it, so that it is announced", () => {
  assert.match(render(null), /<\/button>.*<div role="alert"><\/div>/);
});

test("a refused payment says so right after the button", () => {
  assert.match(
    render("درگاه پرداخت در دسترس نیست."),
    /<\/button><div[^>]*><div role="alert">.*درگاه پرداخت در دسترس نیست\./,
  );
});
