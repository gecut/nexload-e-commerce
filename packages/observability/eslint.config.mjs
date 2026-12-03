import { baseConfig } from "@nexload-sdk/eslint-config/base.js";

export default [
  ...baseConfig,
  {
    // node:test registers tests through un-awaited top-level `test()` calls.
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-floating-promises": "off" },
  },
];
