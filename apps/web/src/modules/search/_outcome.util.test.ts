import assert from "node:assert/strict";
import test from "node:test";

import type { ProductCard, SuggestionState } from "./_suggestions.util";

import { notFoundText, outcomeAnnouncement, quotedText } from "./_outcome.util";

const ready = (query: string): SuggestionState => ({ items: [{ id: 1 }, { id: 2 }] as ProductCard[], query, status: "ready", total: 24 });

test("a screen reader hears how many products are suggested for the text in the field", () => {
  assert.equal(outcomeAnnouncement(ready("کلاه"), "کلاه "), "۲ پیشنهاد");
  // While a newer text is on its way, the count of the older one is no news.
  assert.equal(outcomeAnnouncement(ready("کلاه"), "کلاه قرمز"), "");
});

test("a screen reader hears that nothing was found, and that suggestions are out of reach", () => {
  assert.equal(outcomeAnnouncement({ query: "زرافه", status: "empty" }, "زرافه"), "برای «زرافه» چیزی پیدا نشد.");
  assert.equal(outcomeAnnouncement({ query: "زرافه", status: "empty" }, "زرافه آبی"), "");
  assert.equal(
    outcomeAnnouncement({ query: "کلاه", status: "error" }, "کلاه"),
    "پیشنهادها الان در دسترس نیست. Enter را بزنید تا همهٔ نتیجه‌ها را ببینید.",
  );
  assert.equal(outcomeAnnouncement({ status: "idle" }, ""), "");
});

test("an outcome quotes what the visitor typed only when it belongs to that text", () => {
  assert.equal(quotedText("کلاه abc 12", " كلاه ABC ۱۲ "), "كلاه ABC ۱۲");
  assert.equal(quotedText("کلاه", "کلاه قرمز"), "کلاه");
  assert.equal(notFoundText("کلاه"), "برای «کلاه» چیزی پیدا نشد.");
});
