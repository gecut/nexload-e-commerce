import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const extensions = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx"]);
const skippedDirectories = new Set([".next", "dist", "generated", "migrations", "node_modules"]);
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
// entry; when a list is empty the rule is a hard error everywhere.
const rules = [
  {
    pattern: /\bconsole\.(?:debug|error|info|log|trace|warn)\b/u,
    reason: "console.* in source; use @nexload-sdk/logger through @repo/observability",
    pending: new Set([
      "apps/api/src/modules/auth/otp-delivery.ts",
      "apps/cms/src/scripts/kolahat-importer.ts",
      "apps/cms/src/scripts/reset-db.ts",
      "apps/cms/src/scripts/seed-production.ts",
    ]),
  },
  {
    pattern: /۰۱۲۳۴۵۶۷۸۹|٠١٢٣٤٥٦٧٨٩/u,
    reason: "hand-rolled Persian/Arabic digit table; use @nexload-sdk/persian",
    pending: new Set([
      "apps/cms/src/components/payload/percentage-discount-field.tsx",
      "apps/web/src/modules/auth/_phone-field.tsx",
      "apps/web/src/modules/custom-order/custom-order-demo.tsx",
      "packages/schema/src/semantic-fields.ts",
    ]),
  },
  {
    pattern: /\brevalidate(?:Path|Tag)\b/u,
    reason: "direct Next cache revalidation in CMS; CMS emits invalidation events only",
    only: "apps/cms/",
    pending: new Set(),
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
        const target = rule.pending.has(file) ? warnings : violations;
        target.push(`${file}: ${rule.reason}`);
      }
    }
  }
}

await walk(join(root, "apps"));
await walk(join(root, "packages"));

// Adopted SDK entry points. A missing needle is an error.
const required = [
  ["packages/schema/src/semantic-fields.ts", "@nexload-sdk/payload-fields"],
  ["apps/cms/src/modules/content/rich-text-editor.ts", "@nexload-sdk/payload-editor"],
  ["apps/cms/src/modules/content/rich-text-editor.ts", "createEditor"],
  ["apps/cms/src/payload.config.ts", "createPayloadEndpoints"],
  ["apps/web/next.config.ts", "cacheComponents: true"],
  ["packages/observability/src/index.ts", "@nexload-sdk/logger"],
  ["apps/api/src/lib/env.ts", "@t3-oss/env-core"],
  ["apps/cms/src/lib/env.ts", "@t3-oss/env-"],
  ["apps/web/src/shared/lib/env.server.ts", "@t3-oss/env-nextjs"],
];

// Planned SDK entry points. A missing needle is a warning until the ecosystem
// big-bang plan lands; then the entry moves to `required`.
const planned = [
  ["apps/cms/src/payload.config.ts", "@nexload-sdk/payload-preset"],
  ["apps/cms/src/payload.config.ts", "@nexload-sdk/payload-hooks"],
  ["apps/cms/src/modules/integration/cache-invalidation.hooks.ts", "@nexload-sdk/payload-revalidate"],
  ["apps/web/src/app/api/revalidate/route.ts", "@nexload-sdk/payload-revalidate/next"],
  ["apps/web/src/app/sitemap.ts", "@nexload-sdk/seo"],
  ["apps/web/src/app/robots.ts", "@nexload-sdk/seo"],
  ["apps/web/src/shared/lib/format.ts", "@nexload-sdk/persian"],
  ["packages/schema/src/semantic-fields.ts", "@nexload-sdk/persian"],
];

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
