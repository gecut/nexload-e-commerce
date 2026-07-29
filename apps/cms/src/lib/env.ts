import { EnvManager, merge } from "@nexload-sdk/env";
import { $CmsServicePreset, $NodePreset } from "@nexload-sdk/env/presets";

const manager = new EnvManager(merge($NodePreset, $CmsServicePreset, {
  DATABASE_URL: { type: "string", default: "postgres://postgres:postgres@localhost:5432/nexload_commerce" },
  CMS_HEALTHCHECK_TOKEN: { type: "string", default: "" },
  CUSTOMER_ASSERTION_SECRET: { type: "string", default: "development-only-change-me" },
  PAYLOAD_SECRET: { type: "string", default: "development-only-change-me" },
  WEB_INVALIDATION_URL: {
    type: "string",
    default: "http://localhost:3000/api/revalidate",
  },
  WEB_REVALIDATION_SECRET: { type: "string", default: "development-only-change-me" },
}));

export const cmsEnv = {
  databaseUrl: manager.$("DATABASE_URL"),
  customerAssertionSecret: manager.$("CUSTOMER_ASSERTION_SECRET"),
  healthcheckToken: manager.$("CMS_HEALTHCHECK_TOKEN"),
  nodeEnv: manager.$("NODE_ENV"),
  payloadSecret: manager.$("PAYLOAD_SECRET"),
  webInvalidationUrl: manager.$("WEB_INVALIDATION_URL"),
  webRevalidationSecret: manager.$("WEB_REVALIDATION_SECRET"),
};
