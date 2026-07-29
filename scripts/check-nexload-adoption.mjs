import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const extensions = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx"]);
const violations = [];
const forbidden = [
  ["unstable_cache", "legacy Next cache API"],
  ["@repo/cache-factory", "legacy cache factory"],
  ["x-choobinoo", "legacy internal bypass header"],
  ["@repo/core/payload-types", "Payload document leakage"],
];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if ([".next", "dist", "node_modules"].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (extensions.has(extname(entry.name))) {
      const source = await readFile(path, "utf8");
      const file = relative(root, path);
      for (const [needle, reason] of forbidden) {
        if (source.includes(needle)) violations.push(`${file}: ${reason}`);
      }
    }
  }
}

await walk(join(root, "apps"));
await walk(join(root, "packages"));

const required = [
  ["packages/schema/src/semantic-fields.ts", "@nexload-sdk/payload-fields"],
  ["apps/cms/src/modules/content/rich-text-editor.ts", "@nexload-sdk/payload-editor"],
  ["apps/cms/src/modules/content/rich-text-editor.ts", "createEditor"],
  ["apps/cms/src/payload.config.ts", "createPayloadEndpoints"],
  ["apps/web/next.config.ts", "cacheComponents: true"],
];
for (const [file, needle] of required) {
  const source = await readFile(join(root, file), "utf8");
  if (!source.includes(needle)) violations.push(`${file}: missing ${needle}`);
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Nexload SDK adoption checks passed.");
}
