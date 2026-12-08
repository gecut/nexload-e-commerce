import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Design token check for apps/web (rules: docs/design/DESIGN-SYSTEM.md).
// Every violation is counted per file and rule;
// scripts/design-token-allowlist.json holds today's counts and may only shrink.

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = join(root, "apps/web/src");
const globalsCss = join(sourceRoot, "styles/globals.css");
const allowlistPath = join(root, "scripts/design-token-allowlist.json");
const tightenMessage =
  "tighten the allowlist: node scripts/check-design-tokens.mjs --update";

// Animations declared in globals.css are covered by its reduced-motion rule.
const guardedAnimations = new Set(
  existsSync(globalsCss)
    ? [
        ...readFileSync(globalsCss, "utf8").matchAll(
          /--animate-([a-z0-9-]+)\s*:/g,
        ),
      ].map((found) => found[1])
    : [],
);

const classRules = [
  {
    rule: "arbitrary-size",
    test: (base) =>
      /^(text|leading|w|h|min-w|min-h|max-w|max-h|size|p[xytbrlse]?|m[xytbrlse]?|gap(-[xy])?|space-[xy]|rounded(-[a-z]+)?|inset(-[a-z]+)?|top|bottom|start|end)-\[/.test(
        base,
      ),
  },
  { rule: "arbitrary-shadow", test: (base) => /^shadow-\[/.test(base) },
  {
    rule: "layer",
    test: (base) =>
      /^z-(\[|\d+$)/.test(base) && base !== "z-0" && base !== "z-10",
  },
  {
    rule: "text-opacity",
    test: (base) =>
      /^text-[a-z-]+\/\d+$/.test(base) &&
      !/^text-(xs|sm|base|lg|\d*xl)\//.test(base),
  },
  {
    rule: "font-weight",
    test: (base) => /^font-(black|bold|medium|light|thin)$/.test(base),
  },
  {
    rule: "physical-direction",
    test: (base) =>
      /^(pl|pr|ml|mr|left|right)-/.test(base) ||
      /^text-(left|right)$/.test(base) ||
      /^(border|rounded)-(l|r|tl|tr|bl|br)(-|$)/.test(base),
  },
  {
    rule: "motion-guard",
    test: (base, variants) => {
      const name = /^animate-(.+)$/.exec(base)?.[1];
      if (!name || name === "none" || guardedAnimations.has(name)) return false;
      return !variants.split(":").includes("motion-safe");
    },
  },
  {
    // A resting surface is flat. Only the floating-layer shadow is allowed.
    rule: "resting-shadow",
    test: (base) =>
      /^shadow(-(2xs|xs|sm|md|lg|xl|2xl|inner|surface|raised))?$/.test(base) ||
      /^inset-shadow-(?!none$).+$/.test(base) ||
      /^drop-shadow(-.+)?$/.test(base),
  },
  {
    // A border, divider, ring or outline that draws a line is decorative,
    // except as a focus indicator. A width of 0 and a colour alone pass.
    rule: "decorative-border",
    test: (base, variants) => {
      const draws =
        /^border(-[xytbse])?(-[1-9]\d*)?$/.test(base) ||
        /^divide-[xy](-[1-9]\d*)?$/.test(base) ||
        /^ring(-[1-9]\d*)?$/.test(base) ||
        /^outline(-[1-9]\d*)?$/.test(base);
      if (!draws) return false;
      // Any focus variant counts: focus:, focus-visible:, group-focus-within:,
      // peer-focus:, data-[focus-visible=true]:.
      return !variants.split(":").some((variant) => variant.includes("focus"));
    },
  },
];

// HeroUI's `outline` variant value names the soft button style, which draws no
// line (globals.css), so the class scan skips it: `variant="outline"`,
// `variant={"outline"}`, `variant: "outline"` and a ternary such as
// `variant={isCurrent ? "primary" : "outline"}`. The value must follow the
// variant key with no other attribute (` name=`) in between, so a later
// className is still scanned.
const outlineVariantProp =
  /\bvariant(\s*[:=](?:(?!\s[\w-]+=)[^,;}])*?)(["'`])outline\2/g;

const cssPhysicalDeclaration =
  /^\s*((padding|margin)-(left|right)|left|right)\s*:/;
const nativeControl = /<(button|input|select|textarea)\b/g;
const rawIcons = /[✓←→✕×☰]/g;
// A string literal JSX child: {"←"} (not an attribute value `a={"←"}`).
const stringChild = /(?<!=)\{\s*(["'`])([^"'`]*)\1\s*\}/g;
// Text between `>` or `}` (or line start) and `<` or `{` (or line end).
const jsxText = /(?:^|(?<!=)>|\})([^<>{}]*)(?=[<{]|$)/g;

/** Splits a class-like token into its variant prefix and its base class. */
function splitToken(token) {
  let depth = 0;
  let lastColon = -1;
  for (let index = 0; index < token.length; index += 1) {
    const char = token[index];
    if (char === "[") depth += 1;
    else if (char === "]") depth = Math.max(0, depth - 1);
    else if (char === ":" && depth === 0) lastColon = index;
  }
  const variants = token.slice(0, lastColon + 1);
  const base = token
    .slice(lastColon + 1)
    .replace(/^!/, "")
    .replace(/^-/, "");
  return { variants, base };
}

function isNativeControlExempt(path) {
  return path.includes("/shared/ui/");
}

/** Counts raw icon characters in JSX text and in string literal JSX children. */
function countRawIcons(line) {
  const texts = [...line.matchAll(stringChild)].map((found) => found[2]);
  for (const [, text] of line.matchAll(jsxText)) {
    // Quotes and `=` mean an attribute or code; a leading marker is a comment.
    if (!/["'`=]|^\s*(\/\/|\/\*|\*)/.test(text)) texts.push(text);
  }
  return texts.reduce(
    (sum, text) => sum + (text.match(rawIcons)?.length ?? 0),
    0,
  );
}

/**
 * Scans one apps/web source file. `path` is repo-relative POSIX
 * (`apps/web/src/...`) or app-relative (`src/...`).
 * @returns {Array<{ line: number; rule: string; text: string }>}
 */
export function scanSource(path, source) {
  const isCss = path.endsWith(".css");
  const violations = [];
  source.split("\n").forEach((content, index) => {
    const line = index + 1;
    const classText = content.replace(outlineVariantProp, "variant$1");
    for (const token of classText.split(/[\s"'`{}(),]+/)) {
      if (!token) continue;
      const { variants, base } = splitToken(token);
      for (const { rule, test } of classRules) {
        if (test(base, variants)) violations.push({ line, rule, text: token });
      }
    }
    if (isCss) {
      if (cssPhysicalDeclaration.test(content)) {
        violations.push({
          line,
          rule: "physical-direction",
          text: content.trim(),
        });
      }
      return;
    }
    if (!isNativeControlExempt(path)) {
      for (const found of content.matchAll(nativeControl)) {
        violations.push({ line, rule: "native-control", text: found[0] });
      }
    }
    for (let count = countRawIcons(content); count > 0; count -= 1) {
      violations.push({ line, rule: "raw-icon", text: content.trim() });
    }
  });
  return violations;
}

async function listSourceFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await listSourceFiles(path)));
    else if (
      /\.(tsx|css)$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name)
    )
      files.push(path);
  }
  return files;
}

async function scanRepository() {
  const results = new Map();
  for (const absolute of await listSourceFiles(sourceRoot)) {
    const path = relative(root, absolute).split(sep).join("/");
    const violations = scanSource(path, await readFile(absolute, "utf8"));
    if (violations.length > 0) results.set(path, violations);
  }
  return results;
}

function countByRule(violations) {
  const counts = {};
  for (const { rule } of violations) counts[rule] = (counts[rule] ?? 0) + 1;
  return counts;
}

function sortedCounts(results) {
  const allowlist = {};
  for (const path of [...results.keys()].sort()) {
    const counts = countByRule(results.get(path));
    allowlist[path] = Object.fromEntries(
      Object.keys(counts)
        .sort()
        .map((rule) => [rule, counts[rule]]),
    );
  }
  return allowlist;
}

/** Lists the counts over the allowlist and whether any count is under it. */
function compare(results, allowlist) {
  const over = [];
  let under = false;
  for (const [path, violations] of results) {
    for (const [rule, count] of Object.entries(countByRule(violations))) {
      const allowed = allowlist[path]?.[rule] ?? 0;
      if (count > allowed) {
        over.push(
          `${path}: ${rule} ${count} > allowed ${allowed}`,
          ...violations
            .filter((violation) => violation.rule === rule)
            .map(
              (violation) =>
                `  ${path}:${violation.line} ${rule} ${violation.text}`,
            ),
        );
      }
    }
  }
  for (const [path, rules] of Object.entries(allowlist)) {
    const counts = countByRule(results.get(path) ?? []);
    for (const [rule, allowed] of Object.entries(rules)) {
      if ((counts[rule] ?? 0) < allowed) under = true;
    }
  }
  return { over, under };
}

/**
 * Compares scan results with the allowlist.
 * @returns {{ exitCode: 0 | 1; errors: string[] }}
 */
export function checkAllowlist(results, allowlist) {
  const { over, under } = compare(results, allowlist);
  const errors = [];
  if (over.length > 0) {
    errors.push(
      `Design token violations over the allowlist:\n${over.join("\n")}`,
    );
  }
  if (under) errors.push(tightenMessage);
  return { exitCode: errors.length > 0 ? 1 : 0, errors };
}

/**
 * Plans an `--update`: shrink-only once the file exists, a bootstrap when
 * `allowlist` is null (no file yet).
 * @returns {{ exitCode: 1; error: string } | { exitCode: 0; content: string }}
 */
export function planUpdate(results, allowlist) {
  if (allowlist) {
    const { over } = compare(results, allowlist);
    if (over.length > 0) {
      return {
        exitCode: 1,
        error: `The allowlist can only shrink. Fix these before --update:\n${over.join("\n")}`,
      };
    }
  }
  return {
    exitCode: 0,
    content: `${JSON.stringify(sortedCounts(results), null, 2)}\n`,
  };
}

async function main() {
  const results = await scanRepository();
  const allowlist = existsSync(allowlistPath)
    ? JSON.parse(await readFile(allowlistPath, "utf8"))
    : null;

  if (process.argv.includes("--update")) {
    const plan = planUpdate(results, allowlist);
    if (plan.exitCode === 1) {
      console.error(plan.error);
      process.exitCode = 1;
      return;
    }
    await writeFile(allowlistPath, plan.content);
    console.log("Design token allowlist updated.");
    return;
  }

  const { exitCode, errors } = checkAllowlist(results, allowlist ?? {});
  for (const error of errors) console.error(error);
  process.exitCode = exitCode;
  if (exitCode === 0) console.log("Design tokens match the allowlist.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
