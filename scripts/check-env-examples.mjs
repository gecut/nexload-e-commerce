import { access, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
for (const app of await readdir(join(root, "apps"))) {
  await access(join(root, "apps", app, ".env.example"));
}
console.log("Every app has an environment example.");
