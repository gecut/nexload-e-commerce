import { doctrineConfig } from "@nexload-sdk/eslint-config/doctrine";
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
    // Integration tests register their `test()` calls inside a branch: only with a test database.
    files: ["**/*.integration.test.ts"],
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
  // nexload-way doctrine: file roles, import boundaries, unit size, no default
  // exports and no `switch` in src/. Last, so it wins inside src/.
  ...doctrineConfig,
  {
    // Deferred: oversized units predate the doctrine; split them in their own changes.
    files: ["**/src/**/*.{ts,tsx}"],
    rules: { "nexload/local-unit-size": "off" },
  },
  {
    // Tests check public surfaces end to end and may reach across layers.
    files: ["**/src/**/*.test.{ts,tsx}"],
    rules: { "nexload/import-boundary": "off" },
  },
];
