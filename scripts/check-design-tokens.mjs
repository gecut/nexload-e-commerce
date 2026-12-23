import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Design token check (rules: docs/design/DESIGN-SYSTEM.md).
// apps/web: every violation is counted per file and rule;
// scripts/design-token-allowlist.json holds today's counts and may only shrink.
// Admin theme of apps/cms: every finding fails, no allowlist, and the tokens it
// shares with apps/web have the same values.

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = join(root, "apps/web/src");
const globalsCss = join(sourceRoot, "styles/globals.css");
const adminThemeRoot = join(root, "apps/cms/src/admin/theme");
const adminTokensCss = join(adminThemeRoot, "tokens.css");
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

/** Blanks CSS comments out and keeps every line where it is. */
function withoutComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );
}

// A property with its value up to `;`, `}` or the end. A selector such as
// `a:hover {` ends at `{` and does not match.
const cssDeclaration = /(?<=^|[{};])(\s*)([\w-]+)\s*:([^;{}]*)(?=[;}]|$)/g;

// Every named colour of CSS. `transparent` and `currentColor` are keywords.
const namedColours = `
  aliceblue antiquewhite aqua aquamarine azure beige bisque black
  blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
  chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
  darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
  darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink
  deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey
  honeydew hotpink indianred indigo ivory khaki lavender lavenderblush
  lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
  lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
  limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid
  mediumpurple mediumseagreen mediumslateblue mediumspringgreen
  mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff
  peru pink plum powderblue purple rebeccapurple red rosybrown royalblue
  saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
  slateblue slategray slategrey snow springgreen steelblue tan teal thistle
  tomato turquoise violet wheat white whitesmoke yellow yellowgreen
`
  .trim()
  .split(/\s+/);

const adminThemeRules = [
  {
    rule: "physical-direction",
    pattern:
      /^((padding|margin|border)-(left|right)(-\w+)?|border-(top|bottom)-(left|right)-radius|left|right)(?=\s*:)|^(text-align|float)\s*:\s*(left|right)\b/g,
  },
  {
    rule: "raw-colour",
    // The hash of `url(#name)` is a reference. `color-mix(` is no raw colour.
    pattern:
      /(?<!url\(["']?)#[\da-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi,
  },
  {
    rule: "raw-colour",
    // A whole word only: not `var(--white)`, `white-space` or `url(red.png)`.
    pattern: new RegExp(
      `(?<![\\w./"'-])(${namedColours.join("|")})(?![\\w./("'-])`,
      "gi",
    ),
  },
  { rule: "important", pattern: /!\s*important\b/gi },
];

/**
 * Scans one stylesheet of the admin theme. Only `tokens.css` holds raw colours.
 * @returns {Array<{ line: number; rule: "important" | "physical-direction" | "raw-colour"; text: string }>}
 */
export function scanAdminTheme(path, source) {
  const css = withoutComments(source);
  const rules = adminThemeRules.filter(
    ({ rule }) => rule !== "raw-colour" || !path.endsWith("/tokens.css"),
  );
  return [...css.matchAll(cssDeclaration)].flatMap((found) => {
    const declaration = found[0].slice(found[1].length);
    const start = found.index + found[1].length;
    return rules.flatMap(({ pattern, rule }) =>
      [...declaration.matchAll(pattern)].map((match) => ({
        line: css.slice(0, start + match.index).split("\n").length,
        rule,
        text: declaration.trim().replace(/\s+/g, " "),
      })),
    );
  });
}

/** Linear sRGB to a hex colour; a channel outside the gamut is clipped. */
function linearToHex(channels) {
  const digits = channels.map((channel) => {
    const linear = Math.min(1, Math.max(0, channel));
    const encoded =
      linear <= 0.0031308
        ? 12.92 * linear
        : 1.055 * linear ** (1 / 2.4) - 0.055;
    return Math.round(encoded * 255)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${digits.join("")}`;
}

const multiply = (matrix, vector) =>
  matrix.map((row) =>
    row.reduce((sum, factor, index) => sum + factor * vector[index], 0),
  );

// XYZ D50 (the white point of lab()) to linear sRGB, Bradford adaptation.
const xyzD50ToLinear = [
  [3.1341358529001178, -1.6173863321612538, -0.4906619460083532],
  [-0.978795502912089, 1.916254567259524, 0.03344273116131949],
  [0.07195537988411677, -0.2289768264158322, 1.405386058324125],
];

function labToHex([lightness, a, b]) {
  const y = (lightness + 16) / 116;
  const decode = (value) =>
    value ** 3 > 216 / 24389 ? value ** 3 : ((116 * value - 16) * 27) / 24389;
  const white = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
  const xyz = [y + a / 500, y, y - b / 200].map(
    (value, index) => decode(value) * white[index],
  );
  return linearToHex(multiply(xyzD50ToLinear, xyz));
}

// Björn Ottosson, "A perceptual color space for image processing".
const oklabToLms = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const lmsToLinear = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

function oklchToHex([lightness, chroma, hue]) {
  const angle = (hue * Math.PI) / 180;
  const lms = multiply(oklabToLms, [
    lightness / 100,
    chroma * Math.cos(angle),
    chroma * Math.sin(angle),
  ]);
  return linearToHex(
    multiply(
      lmsToLinear,
      lms.map((value) => value ** 3),
    ),
  );
}

const number = "(-?[\\d.]+)";
const labColour = new RegExp(`^lab\\(${number}%? ${number} ${number}\\)$`);
const oklchColour = new RegExp(`^oklch\\(${number}% ${number} ${number}\\)$`);

/** One spelling per value: px for rem, sRGB hex for lab() and oklch(). */
function normalizeTokenValue(value) {
  const text = value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/([\d.]+)rem\b/g, (_, size) => `${Number(size) * 16}px`)
    .trim();
  const lab = labColour.exec(text);
  if (lab) return labToHex(lab.slice(1).map(Number));
  const oklch = oklchColour.exec(text);
  if (oklch) return oklchToHex(oklch.slice(1).map(Number));
  return text;
}

/** The first value of every custom property, with one var() hop followed. */
function readTokens(css) {
  const raw = new Map();
  for (const [, , name, value] of withoutComments(css).matchAll(
    cssDeclaration,
  )) {
    if (name.startsWith("--") && !raw.has(name)) raw.set(name, value.trim());
  }
  return new Map(
    [...raw].map(([name, value]) => {
      const target = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      return [name, normalizeTokenValue(raw.get(target) ?? value)];
    }),
  );
}

/**
 * Compares the tokens that the storefront and the admin theme both declare.
 * @returns {string[]} one message per difference
 */
export function compareSharedTokens(storefrontCss, adminCss) {
  const storefront = readTokens(storefrontCss);
  return [...readTokens(adminCss)]
    .filter(
      ([name, value]) => storefront.has(name) && storefront.get(name) !== value,
    )
    .map(
      ([name, value]) =>
        `${name}: ${storefront.get(name)} in globals.css, ${value} in tokens.css`,
    );
}

/** Findings of the admin theme. They never reach the allowlist. */
async function checkAdminTheme() {
  const errors = [];
  for (const absolute of await listSourceFiles(adminThemeRoot)) {
    const path = relative(root, absolute).split(sep).join("/");
    const source = await readFile(absolute, "utf8");
    for (const { line, rule, text } of scanAdminTheme(path, source)) {
      errors.push(`${path}:${line} ${rule} ${text}`);
    }
  }
  const differences = compareSharedTokens(
    await readFile(globalsCss, "utf8"),
    await readFile(adminTokensCss, "utf8"),
  );
  return [...errors, ...differences];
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
  const adminErrors = await checkAdminTheme();
  if (adminErrors.length > 0) {
    console.error(`Admin theme violations:\n${adminErrors.join("\n")}`);
    process.exitCode = 1;
  }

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
  if (exitCode === 1) process.exitCode = 1;
  if (!process.exitCode) console.log("Design tokens match the allowlist.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
