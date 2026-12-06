import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { StatusRegion } from "./status-region.comp";

function countMatches(html: string, pattern: RegExp): number {
  return html.match(pattern)?.length ?? 0;
}

test("an empty status region keeps both live containers mounted", () => {
  const html = renderToStaticMarkup(<StatusRegion message={null} />);

  assert.equal(countMatches(html, /role="alert"/g), 1);
  assert.equal(countMatches(html, /role="status"/g), 1);
  assert.match(html, /aria-live="polite"/);
});

test("a success message renders inside the polite container with one role", () => {
  const html = renderToStaticMarkup(
    <StatusRegion message={{ text: "ذخیره شد", tone: "success" }} />,
  );

  assert.equal(countMatches(html, /role="status"/g), 1);
  assert.equal(countMatches(html, /role="alert"/g), 1);
  assert.match(html, /role="status"[^>]*>[\s\S]*ذخیره شد/);
  assert.match(html, /role="alert"[^>]*><\/div>/);
});

test("a danger message renders inside the alert container with one role", () => {
  const html = renderToStaticMarkup(
    <StatusRegion message={{ text: "ثبت نشد", tone: "danger" }} />,
  );

  assert.equal(countMatches(html, /role="alert"/g), 1);
  assert.equal(countMatches(html, /role="status"/g), 1);
  assert.match(html, /role="alert"[^>]*>[\s\S]*ثبت نشد/);
  assert.match(html, /role="status"[^>]*><\/div>/);
});
