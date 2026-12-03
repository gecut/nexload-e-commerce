import { createEnv } from "@t3-oss/env-nextjs";
import "server-only";
import { z } from "zod";

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    CMS_URL: z.string().default("http://localhost:3001"),
    NODE_ENV: z.string().default("development"),
    SITE_URL: z.string().default("http://localhost:3000"),
    WEB_HEALTHCHECK_TOKEN: z.string().default(""),
    WEB_REVALIDATION_SECRET: z.string().default("development-only-change-me"),
  },
});

export const webEnv = {
  cmsUrl: env.CMS_URL,
  healthcheckToken: env.WEB_HEALTHCHECK_TOKEN,
  nodeEnv: env.NODE_ENV,
  revalidationSecret: env.WEB_REVALIDATION_SECRET,
  siteUrl: env.SITE_URL,
};
