import { EnvManager, merge } from "@nexload-sdk/env";
import { $NodePreset, $WebServicePreset } from "@nexload-sdk/env/presets";
import "server-only";

const manager = new EnvManager(merge($NodePreset, $WebServicePreset, {
  CMS_URL: { type: "string", default: "http://localhost:3001" },
  SITE_URL: { type: "string", default: "http://localhost:3000" },
  WEB_HEALTHCHECK_TOKEN: { type: "string", default: "" },
  WEB_REVALIDATION_SECRET: { type: "string", default: "development-only-change-me" },
}));

export const webEnv = {
  cmsUrl: manager.$("CMS_URL"),
  healthcheckToken: manager.$("WEB_HEALTHCHECK_TOKEN"),
  nodeEnv: manager.$("NODE_ENV"),
  revalidationSecret: manager.$("WEB_REVALIDATION_SECRET"),
  siteUrl: manager.$("SITE_URL"),
};
