import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const seen = new Map();
for (const app of await readdir(join(root, "apps"))) {
  const content = await readFile(join(root, "apps", app, ".env.example"), "utf8");
  for (const line of content.split("\n")) {
    const key = line.match(/^([A-Z][A-Z0-9_]*)=/)?.[1];
    if (!key || key.startsWith("NEXT_PUBLIC_") || ["NODE_ENV", "PORT"].includes(key)) continue;
    const owners = seen.get(key) ?? [];
    owners.push(app);
    seen.set(key, owners);
  }
}
const explicitlyShared = new Set([
  "CMS_URL",
  "CUSTOMER_ASSERTION_SECRET",
  "PAYMENT_SERVICE_TOKEN",
  "SITE_URL",
  "SMS_SERVICE_TOKEN",
  "WEB_REVALIDATION_SECRET",
]);
const sealPrivateKeyOwners = seen.get("NEXLOAD_SEAL_PRIVATE_KEY") ?? [];
if (sealPrivateKeyOwners.some((app) => app !== "api")) {
  console.error("NEXLOAD_SEAL_PRIVATE_KEY must belong to apps/api only");
  process.exitCode = 1;
}
const sharedSecrets = [...seen].filter(
  ([key, owners]) => owners.length > 1 && !explicitlyShared.has(key),
);
if (sharedSecrets.length) {
  console.error(sharedSecrets.map(([key, owners]) => `${key}: ${owners.join(", ")}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Environment secret ownership is app-local.");
}
