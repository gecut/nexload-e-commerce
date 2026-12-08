import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const drawerCss = readFileSync(
  new URL("./drawer.css", import.meta.url),
  "utf8",
);
const globalsCss = readFileSync(
  new URL("../../styles/globals.css", import.meta.url),
  "utf8",
);

/** The body of the first `@supports (-webkit-touch-callout: none)` block, braces balanced. */
function iosBlock(css: string) {
  const start = css.indexOf("@supports (-webkit-touch-callout: none)");

  assert.ok(start >= 0, "drawer.css has no iOS-only @supports block");

  const open = css.indexOf("{", start);
  let depth = 0;

  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(open + 1, index);
  }

  throw new Error("the iOS @supports block is not closed");
}

function withoutComments(css: string) {
  return css.replaceAll(/\/\*[\s\S]*?\*\//g, "");
}

// A positioned <body> moves React Aria popovers that open above their trigger, so only iOS with an
// open drawer may position it.
test("only iOS positions <body>, and only while a drawer backdrop is mounted", () => {
  const ios = withoutComments(iosBlock(drawerCss));
  const outside = withoutComments(drawerCss).replace(ios, "");

  assert.match(
    ios,
    /body:has\(\.nexload-drawer-backdrop\)\s*\{\s*position:\s*relative;?\s*\}/,
  );
  assert.match(ios, /\.nexload-drawer-backdrop\s*\{[^}]*position:\s*absolute/);
  assert.doesNotMatch(outside, /body[^{]*\{[^}]*position:\s*relative/);
  assert.doesNotMatch(
    withoutComments(globalsCss),
    /(^|[\s,}])body\s*\{[^}]*position:\s*relative/,
  );
});

// An inset box-shadow paints only a band 100vmax deep; a page-tall iOS backdrop outgrows it.
test("the backdrop dims with its background, never with an inset box-shadow", () => {
  const css = withoutComments(drawerCss);

  assert.doesNotMatch(css, /box-shadow/);
  assert.doesNotMatch(css, /100vmax/);
});
