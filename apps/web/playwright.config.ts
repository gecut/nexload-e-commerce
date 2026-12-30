import { defineConfig } from "@playwright/test";

import { publicOrigin } from "./scripts/rig/config.mjs";

/**
 * The regression tests of the storefront against the running rig, with the build `testing`:
 *
 *   pnpm rig prepare && pnpm rig build testing && pnpm rig up testing && pnpm e2e
 *
 * The files end in `.e2e.ts`, so `bun test` leaves them alone.
 */
export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  // One storefront, one database, and tests that take the CMS away: they cannot run beside each other.
  fullyParallel: false,
  outputDir: ".rig/test-results",
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  timeout: 60_000,
  use: {
    baseURL: publicOrigin,
    ignoreHTTPSErrors: true,
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
    locale: "fa-IR",
  },
  workers: 1,
});
