import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const root = new URL("../", import.meta.url);
const sourceExtensions = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx"]);
const violations = [];
const legacyPackages = [
  "application",
  "cache-factory",
  "core",
  "domain",
  "env",
];

const sdkEntryRules = [
  {
    entries: ["seal/open", "sms/server", "payment/server"],
    allowed: "apps/api/",
    isAllowed: (file) => file.startsWith("apps/api/"),
  },
  {
    entries: ["seal/payload", "sms/payload", "payment/payload"],
    allowed: "apps/cms/",
    isAllowed: (file) => file.startsWith("apps/cms/"),
  },
  {
    entries: ["sms/testing", "payment/testing"],
    allowed: "*.test.ts",
    isAllowed: (file) => /\.test\.tsx?$/.test(file),
  },
];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if ([".next", "dist", "node_modules"].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (sourceExtensions.has(extname(entry.name))) await inspect(path);
  }
}

async function inspect(path) {
  const source = await readFile(path, "utf8");
  const file = relative(root.pathname, path);
  const app = file.match(/^apps\/([^/]+)\//)?.[1];
  if (app && new RegExp(`(?:from|import\\()\\s*["'][^"']*apps\\/(?!${app}\\/)[^"']+["']`).test(source)) {
    violations.push(`${file}: app-to-app source import`);
  }
  if (app !== "cms") {
    for (const match of source.matchAll(/import\s+(type\s+)?[^;]+from\s+["']payload["']/g)) {
      if (!match[1]) violations.push(`${file}: Payload server runtime outside CMS`);
    }
  }
  if (app !== "cms" && /generated\/payload-types/.test(source)) {
    violations.push(`${file}: CMS generated types outside CMS`);
  }
  if (app !== "cms" && /\bgetPayload\b|payload\.config/.test(source)) {
    violations.push(`${file}: Payload Local API outside CMS`);
  }
  for (const legacy of legacyPackages) {
    if (source.includes(`@repo/${legacy}`)) {
      violations.push(`${file}: legacy @repo/${legacy} import`);
    }
  }
  for (const rule of sdkEntryRules) {
    for (const entry of rule.entries) {
      const specifier = new RegExp(
        `["'](@nexload-sdk/${entry}(?:/[^"']*)?)["']`,
        "g",
      );
      if (rule.isAllowed(file)) continue;
      for (const match of source.matchAll(specifier)) {
        violations.push(`${file}: ${match[1]} outside ${rule.allowed}`);
      }
    }
  }
  if (file.startsWith("packages/schema/")
    && /@repo\/contracts|apps\//.test(source)) {
    violations.push(`${file}: schema depends on a consumer/runtime`);
  }
  if (file.startsWith("packages/contracts/")
    && /apps\/|generated\/payload-types/.test(source)) {
    violations.push(`${file}: contracts depend on an app implementation`);
  }
}

await walk(join(root.pathname, "apps"));
await walk(join(root.pathname, "packages"));

if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Workspace boundaries are valid.");
}
