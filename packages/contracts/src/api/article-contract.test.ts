import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "./index";

test(
  "exposes public read-only article routes with validated pagination and category slug", () => {
    assert.deepEqual(
      apiContract.content.listArticles["~orpc"].route, {
        method: "GET",
        path: "/content/articles",
      }
    );
    assert.deepEqual(
      apiContract.content.getArticle["~orpc"].route, {
        method: "GET",
        path: "/content/articles/{slug}",
      }
    );

    const input = apiContract.content.listArticles["~orpc"].inputSchema;
    assert.ok(input);
    assert.deepEqual(
      input.parse({ categorySlug: "guides", page: "2", pageSize: "10", }), {
        categorySlug: "guides",
        page: 2,
        pageSize: 10,
      }
    );
    assert.throws(() => input.parse({ pageSize: 101, }));
  }
);
