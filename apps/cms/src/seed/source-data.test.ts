import assert from "node:assert/strict";
import test from "node:test";

import { match } from "ts-pattern";

import { loadSourceData, type SourceBlogBlock } from "./source-data";

// A letter of the Arabic script (Persian letters included); digits and punctuation do not count.
const persianLetter = /(?=\p{Script=Arabic})\p{L}/u;

function blockText(block: SourceBlogBlock): string {
  return match(block)
    .with({ type: "paragraph" }, { type: "heading" }, { type: "callout" }, { type: "quote" }, ({ text }) => text)
    .with({ type: "checklist" }, ({ items }) => items.join(" "))
    .with({ type: "image" }, ({ caption }) => caption ?? "")
    .exhaustive();
}

// The seed copy is Persian; an article without a Persian letter is foreign or defaced text (C10).
test("every seed article has Persian text in its body and its excerpt", async () => {
  const { posts } = await loadSourceData();

  const offenders = posts
    .filter((post) => !persianLetter.test(post.excerpt) || !persianLetter.test(post.blocks.map(blockText).join(" ")))
    .map((post) => post.id);

  assert.deepEqual(offenders, []);
});
