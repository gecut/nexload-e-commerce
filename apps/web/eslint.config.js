import nextJsConfig from "@nexload-sdk/eslint-config/nextjs.js";

export default [
  {
    ignores: ["scripts/**/*.mjs", "src/**/*.test.mjs"],
  },
  ...nextJsConfig,
];
