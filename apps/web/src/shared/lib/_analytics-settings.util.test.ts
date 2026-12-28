import assert from "node:assert/strict";
import test from "node:test";

import { analyticsSettings } from "./_analytics-settings.util";

const websiteId = "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e";

test("statistics are on only with both variables", () => {
  assert.equal(analyticsSettings(undefined, undefined), null);
  assert.equal(analyticsSettings("https://stats.example", undefined), null);
  assert.equal(analyticsSettings(undefined, websiteId), null);
  assert.deepEqual(analyticsSettings("https://stats.example", websiteId), {
    scriptUrl: "https://stats.example/script.js",
    websiteId,
  });
});

test("the address may end with a slash or have a path", () => {
  assert.equal(analyticsSettings("https://stats.example/", websiteId)?.scriptUrl, "https://stats.example/script.js");
  assert.equal(analyticsSettings("https://example.com/umami/", websiteId)?.scriptUrl, "https://example.com/umami/script.js");
});
