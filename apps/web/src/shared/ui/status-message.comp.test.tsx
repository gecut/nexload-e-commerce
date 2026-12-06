import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { StatusMessage } from "./status-message.comp";

test("a danger status message is an alert", () => {
  const html = renderToStaticMarkup(
    <StatusMessage tone="danger">ثبت نشد</StatusMessage>,
  );

  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /role="status"/);
  assert.match(html, /ثبت نشد/);
});

for (const tone of ["info", "success", "warning"] as const) {
  test(`a ${tone} status message is a polite status`, () => {
    const html = renderToStaticMarkup(
      <StatusMessage tone={tone}>ذخیره شد</StatusMessage>,
    );

    assert.match(html, /role="status"/);
    assert.match(html, /aria-live="polite"/);
    assert.doesNotMatch(html, /role="alert"/);
  });
}

test("the tone sets the alert status the caller passed", () => {
  const success = renderToStaticMarkup(
    <StatusMessage tone="success">ok</StatusMessage>,
  );
  const info = renderToStaticMarkup(
    <StatusMessage tone="info">ok</StatusMessage>,
  );

  assert.match(success, /alert--success/);
  assert.match(info, /alert--accent/);
});

test("a status message shows the title the caller passes above the text", () => {
  const html = renderToStaticMarkup(
    <StatusMessage title="بارگذاری انجام نشد" tone="danger">
      خطای شبکه
    </StatusMessage>,
  );

  assert.match(html, /بارگذاری انجام نشد[\s\S]*خطای شبکه/);
});
