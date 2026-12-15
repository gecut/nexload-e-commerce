import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { enforceSecrets, secretSchema } from "./_secret.util";

const enforce = enforceSecrets(process.env);

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    CDN_URL: z.string().default(""),
    CMS_HEALTHCHECK_TOKEN: z.string().default(""),
    // Fallback provider key, used only when the SMS settings global stores no key.
    COMMERCE_SMS_API_KEY: z.string().default(""),
    CUSTOMER_ASSERTION_SECRET: secretSchema(enforce),
    // Test environments only: no login code is sent by SMS, and every code is 111111.
    CMS_TEST_OTP_ENABLED: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
    DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/nexload_commerce"),
    NEXLOAD_SEAL_PUBLIC_KEY: z.string().min(1),
    NODE_ENV: z.string().default("development"),
    PAYLOAD_SECRET: secretSchema(enforce),
    PAYMENT_SERVICE_TOKEN: secretSchema(enforce),
    SMS_SERVICE_TOKEN: secretSchema(enforce),
    SMS_SETTINGS_ENCRYPTION_KEY: secretSchema(enforce),
    WEB_REVALIDATION_SECRET: secretSchema(enforce),
    WEB_URL: z.string().default("http://localhost:3000"),
  },
});

export const cmsEnv = {
  cdnUrl: env.CDN_URL,
  commerceSmsApiKey: env.COMMERCE_SMS_API_KEY,
  databaseUrl: env.DATABASE_URL,
  customerAssertionSecret: env.CUSTOMER_ASSERTION_SECRET,
  healthcheckToken: env.CMS_HEALTHCHECK_TOKEN,
  nodeEnv: env.NODE_ENV,
  paymentServiceToken: env.PAYMENT_SERVICE_TOKEN,
  sealPublicKey: env.NEXLOAD_SEAL_PUBLIC_KEY,
  smsServiceToken: env.SMS_SERVICE_TOKEN,
  testOtpEnabled: env.CMS_TEST_OTP_ENABLED,
  payloadSecret: env.PAYLOAD_SECRET,
  smsSettingsEncryptionKey: env.SMS_SETTINGS_ENCRYPTION_KEY,
  webRevalidationSecret: env.WEB_REVALIDATION_SECRET,
  webUrl: env.WEB_URL,
};
