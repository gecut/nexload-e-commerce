import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const manifests = [];
for (const group of ["apps", "packages"]) {
  for (const name of await readdir(join(root, group))) {
    const path = join(root, group, name, "package.json");
    try {
      const manifest = JSON.parse(await readFile(path, "utf8"));
      manifests.push({ name: manifest.name, manifest });
    } catch {}
  }
}

const graph = new Map(manifests.map(({ name, manifest }) => [
  name,
  Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })
    .filter((dependency) => manifests.some((item) => item.name === dependency)),
]));

function visit(name, path = []) {
  if (path.includes(name)) throw new Error(`Workspace cycle: ${[...path, name].join(" -> ")}`);
  for (const dependency of graph.get(name) ?? []) visit(dependency, [...path, name]);
}

for (const name of graph.keys()) visit(name);
console.log("No workspace dependency cycles found.");
