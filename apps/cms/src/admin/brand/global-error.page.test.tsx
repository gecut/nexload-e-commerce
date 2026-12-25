import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { AdminGlobalErrorPage } from "./global-error.page.client";

const html = renderToStaticMarkup(<AdminGlobalErrorPage />);
const textsOf = (tag: string) => [...html.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "gu"))].map(([, text]) => text);

void test("a page that cannot open says so in Persian and offers one button", () => {
  assert.match(html, /^<html dir="rtl" lang="fa">/u);
  assert.deepEqual(textsOf("title"), ["صفحه باز نشد."]);
  assert.deepEqual(textsOf("h1"), ["صفحه باز نشد."]);
  assert.deepEqual(textsOf("p"), ["چند دقیقه دیگر دوباره تلاش کنید. اگر باز هم نشد، به مسئول فنی سایت خبر دهید."]);
  assert.deepEqual(textsOf("button"), ["تلاش دوباره"]);
});

void test("the page is white with every setting of the system and needs nothing that can fail", async () => {
  assert.match(html, /color-scheme: ?light/u);
  assert.doesNotMatch(html, /prefers-color-scheme|var\(--/u);

  const source = await readFile(new URL("global-error.page.client.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(source, /^import /mu);
});
