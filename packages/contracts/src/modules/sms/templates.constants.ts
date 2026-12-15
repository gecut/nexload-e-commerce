import { defineSmsTemplates, kavenegarDescriptor, mockSmsDescriptor } from "@nexload-sdk/sms";

/**
 * The shop's SMS templates, shared by CMS and API. Token names are Kavenegar's (`token`, `token10`, `token2`).
 * Every token is required: the shop sends "-" for an empty value (CMS `buildSmsTokens`).
 * The Kavenegar pattern and the mock template equal the key (docs/operations/SMS.md).
 */
export const smsTemplates = defineSmsTemplates([kavenegarDescriptor, mockSmsDescriptor], {
  "otp": { tokens: ["token"], sensitive: true, providers: { kavenegar: { pattern: "otp" }, mock: { template: "otp" } } },
  "order-placed": { tokens: ["token"], providers: { kavenegar: { pattern: "order-placed" }, mock: { template: "order-placed" } } },
  "payment-confirmed": { tokens: ["token"], providers: { kavenegar: { pattern: "payment-confirmed" }, mock: { template: "payment-confirmed" } } },
  "order-processing": { tokens: ["token"], providers: { kavenegar: { pattern: "order-processing" }, mock: { template: "order-processing" } } },
  "order-shipped": { tokens: ["token", "token10", "token2"], providers: { kavenegar: { pattern: "order-shipped" }, mock: { template: "order-shipped" } } },
  "order-delivered": { tokens: ["token"], providers: { kavenegar: { pattern: "order-delivered" }, mock: { template: "order-delivered" } } },
  "order-cancelled": { tokens: ["token"], providers: { kavenegar: { pattern: "order-cancelled" }, mock: { template: "order-cancelled" } } },
  "order-expired": { tokens: ["token"], providers: { kavenegar: { pattern: "order-expired" }, mock: { template: "order-expired" } } },
  "payment-not-accepted": { tokens: ["token"], providers: { kavenegar: { pattern: "payment-not-accepted" }, mock: { template: "payment-not-accepted" } } },
  "refund-issued": { tokens: ["token", "token2"], providers: { kavenegar: { pattern: "refund-issued" }, mock: { template: "refund-issued" } } },
  "custom-order-deposit-paid": { tokens: ["token"], providers: { kavenegar: { pattern: "custom-order-deposit-paid" }, mock: { template: "custom-order-deposit-paid" } } },
  "custom-order-balance-ready": { tokens: ["token", "token2"], providers: { kavenegar: { pattern: "custom-order-balance-ready" }, mock: { template: "custom-order-balance-ready" } } },
  "custom-order-shipped": { tokens: ["token", "token10", "token2"], providers: { kavenegar: { pattern: "custom-order-shipped" }, mock: { template: "custom-order-shipped" } } },
  "admin-new-order": { tokens: ["token", "token2"], providers: { kavenegar: { pattern: "admin-new-order" }, mock: { template: "admin-new-order" } } },
  "admin-order-cancelled": { tokens: ["token"], providers: { kavenegar: { pattern: "admin-order-cancelled" }, mock: { template: "admin-order-cancelled" } } },
  "admin-refund-required": { tokens: ["token", "token2"], providers: { kavenegar: { pattern: "admin-refund-required" }, mock: { template: "admin-refund-required" } } },
  "admin-low-stock": { tokens: ["token", "token10", "token2"], providers: { kavenegar: { pattern: "admin-low-stock" }, mock: { template: "admin-low-stock" } } },
  "admin-sms-failing": { tokens: ["token"], providers: { kavenegar: { pattern: "admin-sms-failing" }, mock: { template: "admin-sms-failing" } } },
  "admin-new-inquiry": { tokens: ["token", "token10"], providers: { kavenegar: { pattern: "admin-new-inquiry" }, mock: { template: "admin-new-inquiry" } } },
});

declare module "@nexload-sdk/sms" {
  interface SmsRegister {
    templates: typeof smsTemplates;
  }
}
