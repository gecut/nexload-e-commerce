import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

import { deploymentUrlSchema } from "./_deployment-url.util";
import { enforceSecrets, secretSchema } from "./_secret.util";
import { TRUSTED_PROXY_HEADERS } from "./_trusted-proxy.constants";
import { sessionCookieDomainSchema } from "./session-cookie.util";

const enforce = enforceSecrets(process.env);

const env = createEnv({
  runtimeEnv: process.env,
  server: {
    API_ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),
    API_HEALTHCHECK_TOKEN: z.string().default(""),
    API_SESSION_SECRET: secretSchema(enforce),
    API_TRUSTED_PROXY_HEADER: z.enum(TRUSTED_PROXY_HEADERS).default(""),
    CMS_SERVICE_AUTHORIZATION: z.string().default(""),
    CMS_URL: z.string().default("http://localhost:3001"),
    CUSTOMER_ASSERTION_SECRET: secretSchema(enforce),
    HOSTNAME: z.string().default("0.0.0.0"),
    NEXLOAD_SEAL_PRIVATE_KEY: z.string().min(1),
    NODE_ENV: z.string().default("development"),
    // Required in production, like the secrets: a localhost default would send customers and Zibal nowhere.
    PAYMENT_CALLBACK_URL: deploymentUrlSchema(enforce, "http://localhost:3002/rpc/payments/callback/zibal"),
    PAYMENT_RESULT_URL: deploymentUrlSchema(enforce, "http://localhost:3002/rpc/payments/result"),
    PAYMENT_SERVICE_TOKEN: secretSchema(enforce),
    // A non-numeric PORT falls back to the default instead of failing startup.
    PORT: z.coerce.number().default(3000)
      .catch(3000),
    PUBLIC_WEB_URL: z.string().default("http://localhost:3000"),
    SESSION_COOKIE_DOMAIN: sessionCookieDomainSchema,
    SMS_SERVICE_TOKEN: secretSchema(enforce),
  },
});

export const apiEnv = {
  allowedOrigins: env.API_ALLOWED_ORIGINS
    .split(",")
    .map((origin: string) => origin.trim())
    .filter(Boolean),
  cmsAuthorization: env.CMS_SERVICE_AUTHORIZATION,
  cmsUrl: env.CMS_URL,
  customerAssertionSecret: env.CUSTOMER_ASSERTION_SECRET,
  healthcheckToken: env.API_HEALTHCHECK_TOKEN,
  hostname: env.HOSTNAME,
  nodeEnv: env.NODE_ENV,
  paymentCallbackUrl: env.PAYMENT_CALLBACK_URL,
  paymentResultUrl: env.PAYMENT_RESULT_URL,
  paymentServiceToken: env.PAYMENT_SERVICE_TOKEN,
  port: env.PORT,
  publicWebUrl: env.PUBLIC_WEB_URL,
  sealPrivateKey: env.NEXLOAD_SEAL_PRIVATE_KEY,
  sessionCookieDomain: env.SESSION_COOKIE_DOMAIN,
  sessionSecret: env.API_SESSION_SECRET,
  smsServiceToken: env.SMS_SERVICE_TOKEN,
  trustedProxyHeader: env.API_TRUSTED_PROXY_HEADER,
};
