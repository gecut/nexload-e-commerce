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
];

const cssPhysicalDeclaration =
  /^\s*((padding|margin)-(left|right)|left|right)\s*:/;
const nativeControl = /<(button|input|select|textarea)\b/g;
const rawIcons = /[✓←→✕×]/g;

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
  return path.includes("/shared/ui/") || path.startsWith("src/shared/ui/");
}

/** Counts raw icon characters that sit in JSX text or in a string literal JSX child. */
function countRawIcons(line) {
  let count = 0;
  for (const found of line.matchAll(rawIcons)) {
    const at = found.index;
    const before = line.slice(0, at);
    const after = line.slice(at + 1);
    const left = Math.max(
      before.lastIndexOf("<"),
      before.lastIndexOf(">"),
      before.lastIndexOf("{"),
      before.lastIndexOf("}"),
    );
    const rightCandidates = ["<", ">", "{", "}"]
      .map((char) => after.indexOf(char))
      .filter((index) => index >= 0);
    const right =
      rightCandidates.length > 0 ? Math.min(...rightCandidates) : -1;
    const leftChar = left >= 0 ? before[left] : "";
    const rightChar = right >= 0 ? after[right] : "";
    const segment = `${before.slice(left + 1)}${found[0]}${right >= 0 ? after.slice(0, right) : after}`;

    const stringChild =
      leftChar === "{" &&
      rightChar === "}" &&
      before[left - 1] !== "=" &&
      /^\s*(["'`])[^"'`]*\1\s*$/.test(segment);
    const jsxText =
      ((leftChar === ">" && before[left - 1] !== "=") ||
        leftChar === "}" ||
        leftChar === "") &&
      (rightChar === "<" || rightChar === "{" || rightChar === "") &&
      !/["'`=]/.test(segment) &&
      !/^\s*(\/\/|\/\*|\*)/.test(segment);
    if (stringChild || jsxText) count += 1;
  }
  return count;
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
    for (const token of content.split(/[\s"'`{}(),]+/)) {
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

function compare(results, allowlist) {
  const over = [];
  let under = false;
  for (const [path, violations] of results) {
    const counts = countByRule(violations);
    for (const [rule, count] of Object.entries(counts)) {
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

async function main() {
  const update = process.argv.includes("--update");
  const results = await scanRepository();
  const exists = existsSync(allowlistPath);
  const allowlist = exists
    ? JSON.parse(await readFile(allowlistPath, "utf8"))
    : {};
  const { over, under } = compare(results, allowlist);

  if (update) {
    if (exists && over.length > 0) {
      console.error(
        `The allowlist can only shrink. Fix these before --update:\n${over.join("\n")}`,
      );
      process.exitCode = 1;
      return;
    }
    await writeFile(
      allowlistPath,
      `${JSON.stringify(sortedCounts(results), null, 2)}\n`,
    );
    console.log("Design token allowlist updated.");
    return;
  }

  if (over.length > 0) {
    console.error(
      `Design token violations over the allowlist:\n${over.join("\n")}`,
    );
    process.exitCode = 1;
  }
  if (under) {
    console.error(tightenMessage);
    process.exitCode = 1;
  }
  if (over.length === 0 && !under)
    console.log("Design tokens match the allowlist.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
