import { EnvManager, merge } from "@nexload-sdk/env";
import { $ApiServicePreset, $NodePreset } from "@nexload-sdk/env/presets";

const manager = new EnvManager(merge(
  $NodePreset, $ApiServicePreset, {
    API_ALLOWED_ORIGINS: { type: "string", default: "http://localhost:3000", },
    API_HEALTHCHECK_TOKEN: { type: "string", default: "", },
    API_SESSION_SECRET: { type: "string", default: "development-only-change-me", },
    CMS_SERVICE_AUTHORIZATION: { type: "string", default: "", },
    CMS_URL: { type: "string", default: "http://localhost:3001", },
    CUSTOMER_ASSERTION_SECRET: { type: "string", default: "development-only-change-me", },
    HOSTNAME: { type: "string", default: "0.0.0.0", },
    PUBLIC_WEB_URL: { type: "string", default: "http://localhost:3000", },
    OTP_DELIVERY_AUTHORIZATION: { type: "string", default: "", },
    OTP_DELIVERY_URL: { type: "string", default: "", },
    PAYMENT_CALLBACK_URL: {
      type: "string",
      default: "http://localhost:3002/rpc/payments/callback/zibal",
    },
    ZIBAL_MERCHANT_ID: { type: "string", default: "", },
  }
));

export const apiEnv = {
  allowedOrigins: manager.$("API_ALLOWED_ORIGINS")
    .split(",")
    .map((origin: string) => origin.trim())
    .filter(Boolean),
  cmsAuthorization: manager.$("CMS_SERVICE_AUTHORIZATION"),
  cmsUrl: manager.$("CMS_URL"),
  customerAssertionSecret: manager.$("CUSTOMER_ASSERTION_SECRET"),
  healthcheckToken: manager.$("API_HEALTHCHECK_TOKEN"),
  hostname: manager.$("HOSTNAME"),
  nodeEnv: manager.$("NODE_ENV"),
  otpDeliveryAuthorization: manager.$("OTP_DELIVERY_AUTHORIZATION"),
  otpDeliveryUrl: manager.$("OTP_DELIVERY_URL"),
  paymentCallbackUrl: manager.$("PAYMENT_CALLBACK_URL"),
  port: manager.$("PORT"),
  publicWebUrl: manager.$("PUBLIC_WEB_URL"),
  sessionSecret: manager.$("API_SESSION_SECRET"),
  zibalMerchantId: manager.$("ZIBAL_MERCHANT_ID"),
};
