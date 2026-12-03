import nextJsConfig from "@nexload-sdk/eslint-config/nextjs.js";

export default [
  {
    // Payload-generated files and migrations are never edited by hand.
    ignores: [
      "src/app/(payload)/admin/**",
      "src/app/(payload)/layout.tsx",
      "src/generated/**",
      "src/migrations/**",
    ],
  },
  ...nextJsConfig,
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
