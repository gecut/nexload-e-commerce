import { baseConfig } from "@nexload-sdk/eslint-config/base.js";

export default [
  ...baseConfig,
  {
    // node:test registers tests through un-awaited top-level `test()` calls.
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-floating-promises": "off" },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-console": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "SwitchStatement",
          message:
            "Use ts-pattern match().exhaustive(). See docs/architecture/CODING-STANDARDS.md.",
        },
      ],
    },
  },
];
