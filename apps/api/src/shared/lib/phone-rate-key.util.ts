import { normalizeIranMobile } from "@nexload-sdk/persian/mobile";

/** Every spelling of one mobile maps to one rate-limit bucket; an invalid value keeps its own. */
export function phoneRateKey (phone: string): string {
  return normalizeIranMobile(phone) ?? phone;
}
