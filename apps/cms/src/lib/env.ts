import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { enforceSecrets, secretSchema } from "./env-secret";

const enforce = enforceSecrets(process.env);

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    CDN_URL: z.string().default(""),
    CMS_HEALTHCHECK_TOKEN: z.string().default(""),
    // Fallback provider key, used only when the SMS settings global stores no key.
    COMMERCE_SMS_API_KEY: z.string().default(""),
    // Test seam: points the Kavenegar client at a local fake provider.
    COMMERCE_SMS_BASE_URL: z.url({ protocol: /^https?$/u, }).default("https://api.kavenegar.com"),
    COMMERCE_SMS_DELIVERY_AUTHORIZATION: z.string().default(""),
    COMMERCE_SMS_DELIVERY_URL: z.string().default("http://localhost:3002/sms/deliver"),
    // Only the literal "true" enables SMS; any other value keeps it off.
    COMMERCE_SMS_ENABLED: z.string().default("false")
      .transform((value) => value === "true"),
    CUSTOMER_ASSERTION_SECRET: secretSchema(enforce),
    DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/nexload_commerce"),
    NODE_ENV: z.string().default("development"),
    PAYLOAD_SECRET: secretSchema(enforce),
    SMS_SETTINGS_ENCRYPTION_KEY: secretSchema(enforce),
    WEB_REVALIDATION_SECRET: secretSchema(enforce),
    WEB_URL: z.string().default("http://localhost:3000"),
  },
});

export const cmsEnv = {
  cdnUrl: env.CDN_URL,
  commerceSmsApiKey: env.COMMERCE_SMS_API_KEY,
  commerceSmsBaseUrl: env.COMMERCE_SMS_BASE_URL,
  commerceSmsDeliveryAuthorization: env.COMMERCE_SMS_DELIVERY_AUTHORIZATION,
  commerceSmsDeliveryUrl: env.COMMERCE_SMS_DELIVERY_URL,
  commerceSmsEnabled: env.COMMERCE_SMS_ENABLED,
  databaseUrl: env.DATABASE_URL,
  customerAssertionSecret: env.CUSTOMER_ASSERTION_SECRET,
  healthcheckToken: env.CMS_HEALTHCHECK_TOKEN,
  nodeEnv: env.NODE_ENV,
  payloadSecret: env.PAYLOAD_SECRET,
  smsSettingsEncryptionKey: env.SMS_SETTINGS_ENCRYPTION_KEY,
  webRevalidationSecret: env.WEB_REVALIDATION_SECRET,
  webUrl: env.WEB_URL,
};
