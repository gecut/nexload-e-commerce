import assert from "node:assert/strict";
import test from "node:test";

import { blogHref, isSharedBlogSearch, readBlogSearchParams } from "./_search-params.util";

test("the category, the search and the page are read from the query", () => {
  assert.deepEqual(
    readBlogSearchParams({ category: "hats", page: "3", q: " نمد " }),
    {
      category: "hats",
      page: 3,
      q: "نمد",
    },
  );
});

test("a repeated parameter keeps its first value", () => {
  assert.deepEqual(
    readBlogSearchParams({ category: ["hats", "care"], q: ["نمد", "کلاه"] }),
    {
      category: "hats",
      page: 1,
      q: "نمد",
    },
  );
});

test("blank, missing or invalid values fall back to no filter and the first page", () => {
  assert.deepEqual(
    readBlogSearchParams({ category: "   ", page: "-2", q: "  " }),
    { page: 1 },
  );
  assert.deepEqual(readBlogSearchParams({ page: "abc" }), { page: 1 });
  assert.deepEqual(readBlogSearchParams({}), { page: 1 });
});

test("a value over 200 characters is ignored", () => {
  const long = "ک".repeat(201);

  assert.deepEqual(readBlogSearchParams({ category: long, q: long }), {
    page: 1,
  });
});

test("the magazine and its pages have addresses of their own; a filter leads to the results", () => {
  assert.equal(blogHref({ page: 1 }), "/blogs");
  assert.equal(blogHref({ page: 3 }), "/blogs/page/3");
  assert.equal(blogHref({ category: "hats", page: 1 }), "/blogs/results?category=hats");
  assert.equal(blogHref({ category: "hats", page: 2, q: "a b" }), "/blogs/results?category=hats&q=a+b&page=2");
});

test("a view that many visitors open is stored, and one that anybody can make up is not", () => {
  const categories = [{ slug: "hats" }];

  assert.equal(isSharedBlogSearch({ page: 1 }, categories), true);
  assert.equal(isSharedBlogSearch({ category: "hats", page: 20 }, categories), true);
  assert.equal(isSharedBlogSearch({ category: "hats", page: 21 }, categories), false);
  assert.equal(isSharedBlogSearch({ category: "made-up", page: 1 }, categories), false);
  assert.equal(isSharedBlogSearch({ category: "hats", page: 1, q: "نمد" }, categories), false);
});
