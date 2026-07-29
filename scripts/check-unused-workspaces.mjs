import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const packages = await readdir(join(root, "packages"));
const referenced = new Set();

for (const group of ["apps", "packages"]) {
  for (const name of await readdir(join(root, group))) {
    try {
      const manifest = JSON.parse(await readFile(join(root, group, name, "package.json"), "utf8"));
      for (const dependency of Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })) {
        referenced.add(dependency);
      }
    } catch {}
  }
}

const unused = [];
for (const directory of packages) {
  try {
    const manifest = JSON.parse(await readFile(join(root, "packages", directory, "package.json"), "utf8"));
    if (!referenced.has(manifest.name)) unused.push(manifest.name);
  } catch {}
}

if (unused.length) {
  console.error(`Unused workspace packages: ${unused.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("All workspace packages have consumers.");
}
