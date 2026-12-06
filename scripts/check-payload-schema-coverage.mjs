import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const schemaRoot = join(root, "packages/schema/src");
const cmsModulesRoot = join(root, "apps/cms/src/modules");
const entities = [];
const mappings = [];
const violations = [];
const importedEntityPaths = new Set();
const schemaExports = JSON.parse(
  await readFile(join(root, "packages/schema/package.json"), "utf8"),
).exports;

// Resolves `@repo/schema/<subpath>` through the package `exports` map, as Node does.
function resolveSchemaEntity(subpath) {
  const key = `./${subpath}`;
  let target = schemaExports[key];
  if (target === undefined) {
    for (const [pattern, value] of Object.entries(schemaExports)) {
      const star = pattern.indexOf("*");
      if (star === -1) continue;
      const prefix = pattern.slice(0, star);
      const suffix = pattern.slice(star + 1);
      if (key.startsWith(prefix) && key.endsWith(suffix) && key.length >= pattern.length - 1) {
        target = value.replace("*", key.slice(prefix.length, key.length - suffix.length));
        break;
      }
    }
  }
  return target === undefined ? undefined : join(root, "packages/schema", target);
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.name.endsWith(".entity.ts")) entities.push(path);
    else if (entry.name.endsWith(".collection.ts") || entry.name.endsWith(".global.ts")) {
      mappings.push(path);
    } else if (entry.name === "collections.ts") {
      violations.push(`${relative(root, path)}: module-wide collection file`);
    }
  }
}

await walk(schemaRoot);
await walk(cmsModulesRoot);

for (const path of mappings) {
  const source = await readFile(path, "utf8");
  const imports = [...source.matchAll(
    /import\s+\{\s*(\w+Entity)\s*\}\s+from\s+"@repo\/schema\/([^"]+)"/gu,
  )];
  if (imports.length !== 1) {
    violations.push(`${relative(root, path)}: expected exactly one canonical entity import`);
    continue;
  }
  const [, entityName, entityPath] = imports[0];
  importedEntityPaths.add(resolveSchemaEntity(entityPath));
  if (!source.includes(`payloadFields(${entityName}).all()`)) {
    violations.push(`${relative(root, path)}: does not consume canonical entity fields`);
  }
}

for (const path of entities) {
  if (!importedEntityPaths.has(path)) {
    violations.push(`${relative(root, path)}: has no Collection or Global mapping`);
  }
}

if (entities.length !== mappings.length) {
  violations.push(`entity/mapping count differs (${entities.length}/${mappings.length})`);
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Payload schema coverage is complete (${entities.length} resources).`);
}
