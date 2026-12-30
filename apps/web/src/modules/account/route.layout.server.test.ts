import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const modules = path.resolve(import.meta.dirname, "..");
const routes = path.resolve(import.meta.dirname, "../../app/(storefront)/profile");

/** The file that a page of `app/` takes its default export from. */
function pageModules(): string[] {
  return readdirSync(routes, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith("page.tsx"))
    .map((file) => {
      const source = readFileSync(path.join(routes, file), "utf8");
      const [, name, door] = /(\w+RoutePage) as default[^}]*\} from "@\/modules\/([\w/-]+)"/u.exec(source) ?? [];

      assert.ok(name && door, file);
      const barrel = readFileSync(path.join(modules, `${door}.ts`), "utf8");
      const [, target] = new RegExp(`${name}[^}]*\\} from "\\./([^"]+)"`, "u").exec(barrel) ?? [];

      assert.ok(target, name);

      return path.join(modules, path.dirname(door), `${target}.tsx`);
    });
}

test("every page of the account checks the session itself, because the frame around it does not", () => {
  const files = pageModules();

  assert.ok(files.length >= 6);
  for (const file of files) assert.match(readFileSync(file, "utf8"), /await requireSession\(/u, file);
});

test("every page that keeps server data in the browser starts anew for each visit and each member", () => {
  const files = pageModules().filter((file) => /\binitial=/u.test(readFileSync(file, "utf8")));

  assert.ok(files.length >= 6);
  for (const file of files) assert.match(readFileSync(file, "utf8"), /<FreshVisit memberId=/u, file);
});
