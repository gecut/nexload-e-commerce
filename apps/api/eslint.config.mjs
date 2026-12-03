import { baseConfig } from "@nexload-sdk/eslint-config/base.js";
import { defineConfig } from "eslint/config";

export default defineConfig(baseConfig, {
  // node:test registers tests through un-awaited top-level `test()` calls.
  files: ["**/*.test.ts"],
  rules: { "@typescript-eslint/no-floating-promises": "off" },
});
