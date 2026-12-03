import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    CDN_URL: z.string().default(""),
    CMS_HEALTHCHECK_TOKEN: z.string().default(""),
    COMMERCE_SMS_DELIVERY_AUTHORIZATION: z.string().default(""),
    COMMERCE_SMS_DELIVERY_URL: z.string().default("http://localhost:3002/sms/deliver"),
    // Only the literal "true" enables SMS; any other value keeps it off.
    COMMERCE_SMS_ENABLED: z.string().default("false")
      .transform((value) => value === "true"),
    CUSTOMER_ASSERTION_SECRET: z.string().default("development-only-change-me"),
    DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/nexload_commerce"),
    NODE_ENV: z.string().default("development"),
    PAYLOAD_SECRET: z.string().default("development-only-change-me"),
    WEB_INVALIDATION_URL: z.string().default("http://localhost:3000/api/revalidate"),
    WEB_REVALIDATION_SECRET: z.string().default("development-only-change-me"),
  },
});

export const cmsEnv = {
  cdnUrl: env.CDN_URL,
  commerceSmsDeliveryAuthorization: env.COMMERCE_SMS_DELIVERY_AUTHORIZATION,
  commerceSmsDeliveryUrl: env.COMMERCE_SMS_DELIVERY_URL,
  commerceSmsEnabled: env.COMMERCE_SMS_ENABLED,
  databaseUrl: env.DATABASE_URL,
  customerAssertionSecret: env.CUSTOMER_ASSERTION_SECRET,
  healthcheckToken: env.CMS_HEALTHCHECK_TOKEN,
  nodeEnv: env.NODE_ENV,
  payloadSecret: env.PAYLOAD_SECRET,
  webInvalidationUrl: env.WEB_INVALIDATION_URL,
  webRevalidationSecret: env.WEB_REVALIDATION_SECRET,
};
