import { doctrineConfig } from "@nexload-sdk/eslint-config/doctrine";
import nextJsConfig from "@nexload-sdk/eslint-config/nextjs.js";

// The doors of modules and shared code, for every file.
const parentPath = {
  // A path through the parent folder would pass every rule below. Only a file outside `src` has no door.
  message: "Use the door of the module or of the shared code: @/modules/<name>, @/shared/ui, @/shared/lib.",
  regex: "^\\.\\.(?!/\\.\\./\\.\\./)",
};

const doors = [
  {
    // Forbid importing another module's internal files.
    // Allowed cross-module entry points: @/modules/<name>, @/modules/<name>/server, @/modules/<name>/client,
    // @/modules/<name>/features (functionality without any look)
    // Blocked: @/modules/<name>/<anything-else>, including _-prefixed private files.
    //
    //   ✅ import { X } from "@/modules/auth"
    //   ✅ import { X } from "@/modules/auth/server"
    //   ✅ import { X } from "@/modules/auth/client"
    //   ❌ import { X } from "@/modules/auth/unified-auth-card.comp.client"
    //   ❌ import { X } from "@/modules/auth/_otp-form.comp.client"
    regex: "^@/modules/[^/]+/(?!server$|client$|features$)[^/]+",
    message:
      "Cross-module imports must use the public entry point: @/modules/<name>, @/modules/<name>/server, @/modules/<name>/client or @/modules/<name>/features. Do not import internal files of another module.",
  },
  {
    // Shared code is reached only through its doors.
    //
    //   ✅ import { LinkButton } from "@/shared/ui"
    //   ✅ import { JsonLdScript } from "@/shared/ui/server"
    //   ✅ import { formatNumber } from "@/shared/lib"
    //   ✅ import { serverApi } from "@/shared/lib/server"
    //   ✅ import { browserApi } from "@/shared/lib/client"
    //   ❌ import { formatNumber } from "@/shared/lib/format.util"
    regex: "^@/shared/(ui|lib)/(?!server$|client$)[^/]+",
    message:
      "Import shared code through its doors: @/shared/ui, @/shared/ui/server, @/shared/lib, @/shared/lib/server or @/shared/lib/client. Do not import a file of @/shared/ui or @/shared/lib directly.",
  },
  {
    // Forbid reaching into shared's private (_-prefixed) files.
    //   ❌ import { X } from "@/shared/ui/_private"
    regex: "^@/shared/.+/_[^/]+",
    message:
      "Do not import _-prefixed private files from @/shared directly. Use the nearest public entry point.",
  },
];

/**
 * The look and the functionality of the storefront are apart, so a shop gets a new look and keeps every feature
 * (docs/architecture/STOREFRONT-FEATURES.md). The role in the file name says on which side a file stands.
 */
const lookFiles = ["src/**/*.{page,comp,layout,skeleton,hook}{,.client,.server}.{ts,tsx}", "src/shared/ui/**"];
const featureFiles = [
  "src/modules/*/features.ts",
  "src/**/*.{feature,service,adapter,schema,util,constants,types,provider}{,.client,.server}.{ts,tsx}",
];

// What the look may take from `@/shared/lib/client`: features that are ready to show, and nothing that calls the shop.
const readyForTheLook = [
  "AccountGateContext",
  "AccountGateReason",
  "AccountGateRequest",
  "CardPrices",
  "OpenAccountGate",
  "PricedCard",
  "logBrowserError",
  "useAccountGate",
  "useAfterLoad",
  "useCardPrices",
  "useLazyPart",
  "useWishlistHeart",
];

// They mount the features and the look together, so they may know both.
const wiringFiles = [
  "src/modules/auth/account-gate.provider.client.tsx",
  "src/modules/site-chrome/storefront.provider.client.tsx",
];

const lookBoundary = [
  {
    allowImportNames: readyForTheLook,
    message: "The look does not call the shop. Put this into a `.feature.client.ts` file and use its hook here.",
    regex: "^@/shared/lib/client$",
  },
  {
    importNames: ["announceSignedIn", "announceSignedOut", "signedInEvent", "signedOutEvent"],
    message: "Who is signed in is a matter of a `.feature.client.ts` file.",
    regex: "^@/shared/lib$",
  },
  {
    message: "The look reads answers and errors from the hook of a feature, not from the API.",
    regex: "^@orpc/",
  },
  {
    message: "The look uses the hook of a feature (`.feature.client.ts`), not the service or adapter behind it.",
    regex: "^\\./.*\\.(service|adapter)(\\.client)?$",
  },
];

// The server reads of a page stand in its `.server` file, which gives them to the look.
const readsBoundary = {
  message: "Read this in the `.page.server` or `.layout.server` file and give it to the look.",
  regex: "^(@/shared/lib/server|@/modules/[^/]+/server|\\./.*\\.server)$",
};

const featureBoundary = [
  {
    message: "A feature knows no look: no component, no icon and no type of them. Give the look data and commands.",
    regex: "^(@/shared/ui|@heroui/|@solar-icons/|react-aria|motion|embla-carousel|next/(link|image)$)",
  },
  {
    message: "A feature knows no look. Move the value or the type to a file of the functionality.",
    regex: "^\\./.*(\\.(page|comp|layout|skeleton|hook)(\\.client|\\.server)?|-look\\.constants)$",
  },
  {
    message: "A feature takes the features of another module from `@/modules/<name>/features`; the other doors bring its look.",
    regex: "^@/modules/[^/]+(/client)?$",
  },
  {
    message: "Import the file itself: the doors of the module bring its look.",
    regex: "^\\.(/(index|client|server))?$",
  },
];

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
          patterns: doors,
        },
      ],
      // `no-restricted-properties`, not `no-restricted-syntax`: the doctrine
      // block below owns `no-restricted-syntax` in src/ and would replace these.
      "no-restricted-properties": [
        "error",
        {
          object: "Intl",
          message: "Use the format helpers from @/shared/lib.",
        },
        {
          property: "toLocaleString",
          message: "Use the format helpers from @/shared/lib.",
        },
        {
          property: "toLocaleDateString",
          message: "Use the format helpers from @/shared/lib.",
        },
        {
          property: "toLocaleTimeString",
          message: "Use the format helpers from @/shared/lib.",
        },
      ],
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
  {
    files: lookFiles,
    rules: { "no-restricted-imports": ["error", { patterns: [...doors, parentPath, ...lookBoundary] }] },
  },
  {
    files: lookFiles,
    ignores: ["src/**/*.server.{ts,tsx}", "src/shared/ui/server.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [...doors, parentPath, ...lookBoundary, readsBoundary] }] },
  },
  {
    files: featureFiles,
    ignores: ["src/shared/ui/**", "src/shared/lib/**", ...wiringFiles],
    rules: { "no-restricted-imports": ["error", { patterns: [...doors, parentPath, ...featureBoundary] }] },
  },
  {
    files: ["src/shared/lib/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [...doors, parentPath, ...featureBoundary.slice(0, 1)] }] },
  },
  {
    files: ["src/shared/lib/format.util.ts"],
    rules: { "no-restricted-properties": "off" },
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
  {
    // Decision D2: `server.ts` and `client.ts` are module and shared doors next
    // to `index.ts`, to keep the Server/Client split. The doctrine knows only
    // `index.ts`; `@/modules` and `@/shared` boundaries are enforced by
    // `no-restricted-imports` above.
    files: ["**/src/**/*.{ts,tsx}"],
    rules: {
      "nexload/file-role": "off",
      "nexload/import-boundary": "off",
    },
  },
];
