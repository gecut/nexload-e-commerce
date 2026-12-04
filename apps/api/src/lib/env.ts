import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

import { enforceSecrets, secretSchema } from "./env-secret";
import { sessionCookieDomainSchema } from "./session-cookies";
import { TRUSTED_PROXY_HEADERS } from "./trusted-proxy-headers";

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
    NODE_ENV: z.string().default("development"),
    OTP_DELIVERY_AUTHORIZATION: z.string().default(""),
    OTP_DELIVERY_URL: z.string().default(""),
    PAYMENT_CALLBACK_URL: z.string().default("http://localhost:3002/rpc/payments/callback/zibal"),
    // A non-numeric PORT falls back to the default instead of failing startup.
    PORT: z.coerce.number().default(3000)
      .catch(3000),
    PUBLIC_WEB_URL: z.string().default("http://localhost:3000"),
    SESSION_COOKIE_DOMAIN: sessionCookieDomainSchema,
    ZIBAL_MERCHANT_ID: z.string().default(""),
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
  otpDeliveryAuthorization: env.OTP_DELIVERY_AUTHORIZATION,
  otpDeliveryUrl: env.OTP_DELIVERY_URL,
  paymentCallbackUrl: env.PAYMENT_CALLBACK_URL,
  port: env.PORT,
  publicWebUrl: env.PUBLIC_WEB_URL,
  sessionCookieDomain: env.SESSION_COOKIE_DOMAIN,
  sessionSecret: env.API_SESSION_SECRET,
  trustedProxyHeader: env.API_TRUSTED_PROXY_HEADER,
  zibalMerchantId: env.ZIBAL_MERCHANT_ID,
};
