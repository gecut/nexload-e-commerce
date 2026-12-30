/**
 * Writes `src/styles/heroui.css`: the style sheet of HeroUI with only the components that the storefront uses.
 *
 *   node scripts/heroui-styles.mjs          writes the file
 *   node scripts/heroui-styles.mjs --check  fails when it does not match the source (part of `pnpm lint`)
 *
 * `@heroui/styles` as a whole is 250 KB of rules that no page needs, in the one file that every first paint waits for.
 * A component counts as used when the source imports it from `@heroui/react`, when a used component renders it, or when a
 * class name of it stands in the source.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const styles = path.join(root, "node_modules/@heroui/styles/dist");
const react = path.join(root, "node_modules/@heroui/react/dist/components");
const target = path.join(root, "src/styles/heroui.css");
const read = (file) => readFileSync(file, "utf8");
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])|([A-Z])([A-Z][a-z])/gu, "$1$3-$2$4").toLowerCase();

const sources = readdirSync(path.join(root, "src"), { recursive: true })
  .filter((file) => /\.(?:tsx?|css)$/u.test(file) && !/\.test\./u.test(file) && file !== "styles/heroui.css")
  .map((file) => read(path.join(root, "src", file)))
  .join("\n");
// The order of the package matters: shared parts come first, so the parts that contain them can override them.
const order = [...read(path.join(styles, "components/index.css")).matchAll(/@import "\.\/([a-z0-9-]+)\.css"/gu)].map((match) => match[1]);
const used = new Set();

function use(name) {
  if (used.has(name)) return;
  used.add(name);
  const directory = path.join(react, name);

  if (!existsSync(directory)) return;
  for (const file of readdirSync(directory).filter((entry) => entry.endsWith(".js"))) {
    for (const match of read(path.join(directory, file)).matchAll(/from '\.\.\/([a-z0-9-]+)\//gu)) use(match[1]);
  }
}

for (const match of sources.matchAll(/import (?:type )?\{([^}]*)\} from "@heroui\/react"/gu)) {
  for (const name of match[1].split(",").map((part) => part.trim().replace(/^type /u, ""))) if (/^[A-Z]/u.test(name)) use(kebab(name));
}
for (const match of sources.matchAll(/\b([a-z]+)Variants\b/gu)) use(kebab(match[1]));
for (const name of order) if (new RegExp(`["\\s.\`]${name}(?:__|--)[a-z]`, "u").test(sources)) use(name);
// Some parts have a file of their own that no component directory names.
const partsOf = { "input-otp": [], "list-box": ["list-box-item", "list-box-section"], "text-area": ["textarea"], "text-field": ["textfield"] };

for (const [name, parts] of Object.entries(partsOf)) if (used.has(name)) for (const part of parts) use(part);

const list = order.filter((name) => used.has(name));
const css = `/* Written by scripts/heroui-styles.mjs from the components that the source uses. Do not edit: run \`pnpm --filter web styles:build\`. */
@import "tw-animate-css";
@import "@heroui/styles/base" layer(base);
@import "@heroui/styles/base/scrollbar.css" layer(base);
${list.map((name) => `@import "@heroui/styles/components/${name}.css" layer(components);`).join("\n")}
@import "@heroui/styles/themes/default" layer(theme);
@import "@heroui/styles/utilities";
@import "@heroui/styles/variants";
`;

if (process.argv.includes("--check")) {
  if (!existsSync(target) || read(target) !== css) {
    process.stderr.write("src/styles/heroui.css does not match the HeroUI components in use. Run `pnpm --filter web styles:build`.\n");
    process.exitCode = 1;
  }
} else {
  writeFileSync(target, css);
  process.stdout.write(`${list.length} of ${order.length} component styles\n`);
}
