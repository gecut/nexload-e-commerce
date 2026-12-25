import assert from "node:assert/strict";
import test from "node:test";

import { richTextFromBlogBlocks } from "./rich-text";
import { loadSourceData } from "./source-data";

// The editor of a long text has these two sizes, and Payload refuses to publish a text with another one.
test("every heading of a seed article has a size that the editor knows", async () => {
  const { posts } = await loadSourceData();
  const sizes = posts.flatMap(({ blocks }) => richTextFromBlogBlocks(blocks).root.children)
    .filter(({ type }) => type === "heading")
    .map(({ tag }) => tag);

  assert.deepEqual([...new Set(sizes)].sort(), ["h2", "h3"]);
});
