import * as z from "zod";

/**
 * A URL the deployment must set: required when `enforce` is true (production), the local default otherwise. Either
 * way the value must be a URL, so a typo fails at startup instead of on the first payment.
 */
export function deploymentUrlSchema(enforce: boolean, localDefault: string): z.ZodType<string> {
  if (enforce) return z.url();

  return z.url().default(localDefault);
}
