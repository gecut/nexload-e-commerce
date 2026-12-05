import nextJsConfig from "@nexload-sdk/eslint-config/nextjs.js";

export default [
  {
    ignores: [".next/**", "out/**", "scripts/**/*.mjs"],
  },
  ...nextJsConfig,
  {
    // node:test registers tests through un-awaited top-level `test()` calls.
    files: ["**/*.test.{ts,tsx}"],
    rules: { "@typescript-eslint/no-floating-promises": "off" },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-console": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              // Forbid importing another module's internal files.
              // Allowed cross-module entry points: @/modules/<name>, @/modules/<name>/server, @/modules/<name>/client
              // Blocked: @/modules/<name>/<anything-else>, including _-prefixed private files.
              //
              //   ✅ import { X } from "@/modules/auth"
              //   ✅ import { X } from "@/modules/auth/server"
              //   ✅ import { X } from "@/modules/auth/client"
              //   ❌ import { X } from "@/modules/auth/unified-auth-card"
              //   ❌ import { X } from "@/modules/auth/_phone-field"
              regex: "^@/modules/[^/]+/(?!server$|client$)[^/]+",
              message:
                "Cross-module imports must use the public entry point: @/modules/<name>, @/modules/<name>/server, or @/modules/<name>/client. Do not import internal files of another module.",
            },
            {
              // Forbid reaching into shared's private (_-prefixed) files.
              //   ❌ import { X } from "@/shared/ui/_private"
              regex: "^@/shared/.+/_[^/]+",
              message:
                "Do not import _-prefixed private files from @/shared directly. Use the nearest public entry point.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.object.name='Intl']",
          message: "Use @/shared/lib/format.",
        },
        {
          selector: "CallExpression[callee.object.name='Intl']",
          message: "Use @/shared/lib/format.",
        },
        {
          selector: "CallExpression[callee.property.name=/^toLocale(String|DateString|TimeString)$/]",
          message: "Use @/shared/lib/format.",
        },
        {
          selector: "SwitchStatement",
          message:
            "Use ts-pattern match().exhaustive(). See docs/architecture/CODING-STANDARDS.md.",
        },
      ],
    },
  },
  {
    files: ["src/shared/lib/format.ts"],
    rules: {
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

