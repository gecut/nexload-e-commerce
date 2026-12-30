import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const extensions = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx"]);
const skippedDirectories = new Set([".next", ".rig", "dist", "generated", "migrations", "node_modules"]);
const violations = [];
const warnings = [];

// Substrings that must not appear in any app or package source file.
const forbidden = [
  ["unstable_cache", "legacy Next cache API"],
  ["@repo/cache-factory", "legacy cache factory"],
  ["x-choobinoo", "legacy internal bypass header"],
  ["@repo/core/payload-types", "Payload document leakage"],
  ["@nexload-sdk/env", "deprecated env package; use @t3-oss/env-core or @t3-oss/env-nextjs"],
];

// Pattern rules. A file listed in `pending` is not migrated yet: it produces a
// warning instead of an error. The ecosystem big-bang plan removes each pending
// entry; a rule without `pending` is a hard error everywhere.
const rules = [
  {
    pattern: /\bconsole\.(?:debug|error|info|log|trace|warn)\b/u,
    reason: "console.* in source; use @nexload-sdk/logger through @repo/observability",
  },
  {
    pattern: /۰۱۲۳۴۵۶۷۸۹|٠١٢٣٤٥٦٧٨٩/u,
    reason: "hand-rolled Persian/Arabic digit table; use @nexload-sdk/persian",
  },
  {
    pattern: /\brevalidate(?:Path|Tag)\b/u,
    reason: "direct Next cache revalidation in CMS; CMS sends cache tags through @nexload-sdk/payload-revalidate",
    only: "apps/cms/",
  },
];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (skippedDirectories.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (extensions.has(extname(entry.name))) {
      const source = await readFile(path, "utf8");
      const file = relative(root, path);
      for (const [needle, reason] of forbidden) {
        if (source.includes(needle)) violations.push(`${file}: ${reason}`);
      }
      for (const rule of rules) {
        if (rule.only && !file.startsWith(rule.only)) continue;
        if (!rule.pattern.test(source)) continue;
        const target = rule.pending?.has(file) ? warnings : violations;
        target.push(`${file}: ${rule.reason}`);
      }
    }
  }
}

await walk(join(root, "apps"));
await walk(join(root, "packages"));

// Adopted SDK entry points. A missing needle is an error.
const required = [
  ["packages/schema/src/modules/fields/semantic-fields.util.ts", "@nexload-sdk/payload-fields"],
  ["apps/cms/src/shared/lib/rich-text-editor.util.ts", "@nexload-sdk/payload-editor"],
  ["apps/cms/src/shared/lib/rich-text-editor.util.ts", "createEditor"],
  ["apps/cms/src/payload.config.ts", "createPayloadEndpoints"],
  ["apps/cms/src/payload.config.ts", "@nexload-sdk/payload-preset"],
  ["apps/web/next.config.ts", "cacheComponents: true"],
  ["packages/observability/src/modules/logging/logger.service.ts", "@nexload-sdk/logger"],
  ["apps/api/src/shared/lib/env.constants.ts", "@t3-oss/env-core"],
  ["apps/cms/src/shared/lib/env.constants.ts", "@t3-oss/env-"],
  ["apps/web/src/shared/lib/env.constants.server.ts", "@t3-oss/env-nextjs"],
  ["packages/schema/src/modules/fields/semantic-fields.util.ts", "@nexload-sdk/persian"],
  ["apps/web/src/shared/lib/format.util.ts", "@nexload-sdk/persian"],
  ["apps/web/src/modules/site-chrome/sitemap.service.server.ts", "@nexload-sdk/seo"],
  ["apps/web/src/modules/site-chrome/robots.service.server.ts", "@nexload-sdk/seo"],
  ["apps/cms/src/modules/integration/revalidation.adapter.ts", "@nexload-sdk/payload-revalidate"],
  ["apps/web/src/modules/content/revalidate.endpoint.server.ts", "@nexload-sdk/payload-revalidate/next"],
];

// Planned SDK entry points. A missing needle is a warning until the ecosystem
// big-bang plan lands; then the entry moves to `required`.
const planned = [];

for (const [file, needle] of required) {
  const source = await readFile(join(root, file), "utf8");
  if (!source.includes(needle)) violations.push(`${file}: missing ${needle}`);
}
for (const [file, needle] of planned) {
  const source = await readFile(join(root, file), "utf8");
  if (!source.includes(needle)) warnings.push(`${file}: not migrated to ${needle}`);
}

if (warnings.length) {
  console.warn(`Pending Nexload SDK adoption (${warnings.length} warnings):\n${warnings.join("\n")}`);
}
if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Nexload SDK adoption checks passed.");
}
