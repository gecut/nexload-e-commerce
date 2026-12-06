import assert from "node:assert/strict";
import test from "node:test";

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { ProfileShell } from "./shell.layout.client";

test("the single mobile column cannot grow wider than the page for the scrolling section nav", () => {
  const html = renderToStaticMarkup(
    <PathnameContext.Provider value="/profile">
      <ProfileShell>
        <p>محتوا</p>
      </ProfileShell>
    </PathnameContext.Provider>,
  );
  const grid = /^<div class="[^"]*"><div class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(grid, /\bgrid-cols-1\b/);
});
