import assert from "node:assert/strict";
import { test } from "node:test";

import {
  checkAllowlist,
  planUpdate,
  scanSource,
} from "./check-design-tokens.mjs";

const rulesOf = (path, source) =>
  scanSource(path, source).map((violation) => violation.rule);

test("an arbitrary text size counts once and a data-[…] state selector passes", () => {
  assert.deepEqual(
    rulesOf(
      "src/modules/cart/x.tsx",
      'className="text-[11px] data-[selected=true]:bg-accent"',
    ),
    ["arbitrary-size"],
  );
});

test("an arbitrary shadow is reported", () => {
  assert.deepEqual(
    rulesOf(
      "src/modules/cart/x.tsx",
      'className="shadow-[0_12px_40px_rgb(0_0_0)]"',
    ),
    ["arbitrary-shadow"],
  );
});

test("z-50 is a layer violation", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="z-50"'), [
    "layer",
  ]);
});

test("z-10 is local stacking and passes", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="z-10"'), []);
});

test("text colour opacity is reported", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="text-foreground/60"'),
    ["text-opacity"],
  );
});

test("background opacity passes", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="bg-foreground/5"'),
    [],
  );
});

test("font-black is a font-weight violation", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="font-black"'),
    ["font-weight"],
  );
});

test("pl-4 is physical and ps-4 is logical", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="pl-4 ps-4"'), [
    "physical-direction",
  ]);
});

test("rounded-lg and border-lime-500 are not physical", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="rounded-lg border-lime-500"'),
    [],
  );
});

test("a native button outside shared/ui is reported", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<button type="button">'),
    ["native-control"],
  );
});

test("a native button inside shared/ui passes", () => {
  assert.deepEqual(
    rulesOf("src/shared/ui/x.tsx", '<button type="button">'),
    [],
  );
});

test("the same shared/ui exemption holds for a repo-relative path", () => {
  assert.deepEqual(
    rulesOf("apps/web/src/shared/ui/x.tsx", '<button type="button">'),
    [],
  );
});

test("a raw icon in JSX text is reported", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", "<span>✓</span>"), [
    "raw-icon",
  ]);
});

test("the menu glyph ☰ in JSX text is a raw icon", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", "<span>☰</span>"), [
    "raw-icon",
  ]);
});

test("a raw icon in a string literal child is reported", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", '<span>{"←"}</span>'), [
    "raw-icon",
  ]);
});

test("each raw icon on a line counts once", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", "<p>✓ and ✕</p>"), [
    "raw-icon",
    "raw-icon",
  ]);
});

test("a raw icon in an attribute value passes", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<span aria-label="✓">ok</span>'),
    [],
  );
});

test("a raw icon in a comment passes", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", "// ✓ done"), []);
});

test("a raw icon in non-JSX code passes", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'const mark = "✓";'), []);
});

test("each violation carries its 1-based line and the matched text", () => {
  assert.deepEqual(
    scanSource(
      "src/modules/cart/x.tsx",
      '<div>\n  <p className="font-bold">\n',
    ),
    [{ line: 2, rule: "font-weight", text: "font-bold" }],
  );
});

// Fixtures for the allowlist: font-bold is one font-weight violation per use.
const results = (files) =>
  new Map(
    Object.entries(files).map(([path, source]) => [
      path,
      scanSource(path, source),
    ]),
  );
const bold = 'className="font-bold"';

test("a count over the allowlist exits 1 and names the file, line and rule", () => {
  const verdict = checkAllowlist(
    results({ "apps/web/src/a.tsx": `${bold}\n${bold}` }),
    { "apps/web/src/a.tsx": { "font-weight": 1 } },
  );
  assert.equal(verdict.exitCode, 1);
  assert.match(
    verdict.errors.join("\n"),
    /apps\/web\/src\/a\.tsx: font-weight 2 > allowed 1/,
  );
  assert.match(
    verdict.errors.join("\n"),
    /apps\/web\/src\/a\.tsx:2 font-weight font-bold/,
  );
});

test("a file missing from the allowlist has an allowed count of 0", () => {
  const verdict = checkAllowlist(results({ "apps/web/src/a.tsx": bold }), {});
  assert.equal(verdict.exitCode, 1);
  assert.match(verdict.errors.join("\n"), /font-weight 1 > allowed 0/);
});

test("a count under the allowlist exits 1 and asks to tighten", () => {
  const verdict = checkAllowlist(results({ "apps/web/src/a.tsx": bold }), {
    "apps/web/src/a.tsx": { "font-weight": 2 },
  });
  assert.equal(verdict.exitCode, 1);
  assert.deepEqual(verdict.errors, [
    "tighten the allowlist: node scripts/check-design-tokens.mjs --update",
  ]);
});

test("an allowlisted file that no longer has violations asks to tighten", () => {
  const verdict = checkAllowlist(new Map(), {
    "apps/web/src/gone.tsx": { "font-weight": 1 },
  });
  assert.equal(verdict.exitCode, 1);
  assert.deepEqual(verdict.errors, [
    "tighten the allowlist: node scripts/check-design-tokens.mjs --update",
  ]);
});

test("a count equal to the allowlist exits 0 with no errors", () => {
  const verdict = checkAllowlist(results({ "apps/web/src/a.tsx": bold }), {
    "apps/web/src/a.tsx": { "font-weight": 1 },
  });
  assert.deepEqual(verdict, { exitCode: 0, errors: [] });
});

test("--update refuses to raise a count and writes nothing", () => {
  const plan = planUpdate(
    results({ "apps/web/src/a.tsx": `${bold}\n${bold}` }),
    { "apps/web/src/a.tsx": { "font-weight": 1 } },
  );
  assert.equal(plan.exitCode, 1);
  assert.equal(plan.content, undefined);
  assert.match(plan.error, /can only shrink/);
});

test("--update refuses to add a file that is not in the allowlist", () => {
  const plan = planUpdate(results({ "apps/web/src/new.tsx": bold }), {
    "apps/web/src/a.tsx": { "font-weight": 1 },
  });
  assert.equal(plan.exitCode, 1);
  assert.equal(plan.content, undefined);
});

test("--update lowers a count", () => {
  const plan = planUpdate(results({ "apps/web/src/a.tsx": bold }), {
    "apps/web/src/a.tsx": { "font-weight": 3 },
  });
  assert.equal(plan.exitCode, 0);
  assert.equal(
    plan.content,
    '{\n  "apps/web/src/a.tsx": {\n    "font-weight": 1\n  }\n}\n',
  );
});

test("--update drops a file that has no violations left", () => {
  const plan = planUpdate(new Map(), {
    "apps/web/src/gone.tsx": { "font-weight": 1 },
  });
  assert.equal(plan.exitCode, 0);
  assert.equal(plan.content, "{}\n");
});

test("--update bootstraps a missing allowlist from the current counts", () => {
  const plan = planUpdate(
    results({ "apps/web/src/a.tsx": `${bold}\n${bold}` }),
    null,
  );
  assert.equal(plan.exitCode, 0);
  assert.equal(
    plan.content,
    '{\n  "apps/web/src/a.tsx": {\n    "font-weight": 2\n  }\n}\n',
  );
});

test("--update writes file paths and rule names in sorted order", () => {
  const plan = planUpdate(
    results({
      "apps/web/src/b.tsx": bold,
      "apps/web/src/a.tsx": 'className="z-50 font-bold"',
    }),
    null,
  );
  assert.equal(
    plan.content,
    [
      "{",
      '  "apps/web/src/a.tsx": {',
      '    "font-weight": 1,',
      '    "layer": 1',
      "  },",
      '  "apps/web/src/b.tsx": {',
      '    "font-weight": 1',
      "  }",
      "}",
      "",
    ].join("\n"),
  );
});

test("a resting shadow is reported and the overlay shadow passes", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-surface"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-raised"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="drop-shadow-xl"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow"'), ["resting-shadow"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="shadow-overlay shadow-none"'), []);
});

test("a border that draws a line is reported; a colour alone is not", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-t"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-b-2"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="divide-y"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="ring-2"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="border-border/60 border-accent border-0 border-none"'), []);
});

test("focus rings and focus borders pass", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="focus-visible:ring-2 focus:border data-[focus-visible=true]:ring-2"'),
    [],
  );
});

test("every inset and small resting shadow is reported; inset-shadow-none passes", () => {
  for (const token of ["shadow-2xs", "shadow-xs", "shadow-inner", "inset-shadow-sm"]) {
    assert.deepEqual(rulesOf("src/modules/cart/x.tsx", `className="${token}"`), ["resting-shadow"]);
  }
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="inset-shadow-none"'), []);
});

test("any focus variant exempts a border; hover and breakpoint variants do not", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="group-focus-within:border peer-focus:ring-2"'),
    [],
  );
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="hover:border"'), ["decorative-border"]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="md:border"'), ["decorative-border"]);
});

test("the HeroUI variant prop value outline passes: it renders the soft style", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<Button variant="outline">'),
    [],
  );
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<Button variant={"outline"}>'),
    [],
  );
});

test("the outline variant passes in an object and in a ternary", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'buttonVariants({ size: "sm", variant: "outline" })'),
    [],
  );
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'variant={page === currentPage ? "primary" : "outline"}'),
    [],
  );
});

test("an outline class after a variant attribute is still reported", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<Button variant="primary" className="outline">'),
    ["decorative-border"],
  );
});

test("outline as a class is still a decorative line", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="outline"'),
    ["decorative-border"],
  );
});
