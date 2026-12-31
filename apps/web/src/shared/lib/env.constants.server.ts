import { createEnv } from "@t3-oss/env-nextjs";
import "server-only";
import * as z from "zod";

import { enforceSecrets, secretSchema } from "./_secret.util";

const localHosts = new Set(["127.0.0.1", "[::1]", "localhost"]);

// Same rule as @nexload-sdk/seo `assertSiteUrl`: an https origin (http only on localhost), no credentials, path, query or hash.
function isSiteOrigin(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  const secure = url.protocol === "https:" || (url.protocol === "http:" && localHosts.has(url.hostname));

  return secure
    && url.username === ""
    && url.password === ""
    && url.pathname === "/"
    && url.search === ""
    && url.hash === "";
}

const enforce = enforceSecrets(process.env);

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    API_INTERNAL_URL: z.url().default("http://localhost:3002/rpc"),
    CMS_URL: z.string().default("http://localhost:3001"),
    NODE_ENV: z.string().default("development"),
    PORT: z.coerce.number().int().default(3000),
    SITE_URL: z.string()
      .refine(isSiteOrigin, "SITE_URL must be an https origin (http only on localhost) without path, query or hash")
      .default("http://localhost:3000"),
    WEB_HEALTHCHECK_TOKEN: z.string().default(""),
    WEB_REVALIDATION_SECRET: secretSchema(enforce),
    /** Fills the pages after a start. `off` only for a test that looks at the pages of the image itself. */
    WEB_WARM_UP: z.enum(["off", "on"]).default("on"),
  },
});

export const webEnv = {
  apiInternalUrl: env.API_INTERNAL_URL,
  cmsUrl: env.CMS_URL,
  healthcheckToken: env.WEB_HEALTHCHECK_TOKEN,
  nodeEnv: env.NODE_ENV,
  /** The server itself, past the edge. */
  ownOrigin: `http://127.0.0.1:${env.PORT}`,
  revalidationSecret: env.WEB_REVALIDATION_SECRET,
  siteUrl: env.SITE_URL,
  warmUp: env.NODE_ENV === "production" && env.WEB_WARM_UP === "on",
};
