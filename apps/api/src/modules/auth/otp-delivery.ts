import logger from "@nexload-sdk/logger";

import { apiEnv } from "../../lib/env";

export async function deliverOtp (
  phone: string, code: string
): Promise<void> {
  if (!apiEnv.otpDeliveryUrl) {
    if (apiEnv.nodeEnv === "production") {
      throw new Error("OTP_DELIVERY_URL is required in production.");
    }
    logger.warn(
      { phone, code, }, "Development OTP delivery"
    );
    return;
  }

  const response = await fetch(
    apiEnv.otpDeliveryUrl, {
      body: JSON.stringify({ code, phone, }),
      headers: {
        "content-type": "application/json",
        ...(apiEnv.otpDeliveryAuthorization
          ? { authorization: apiEnv.otpDeliveryAuthorization, }
          : {}),
      },
      method: "POST",
      signal: AbortSignal.timeout(5_000),
    }
  );
  if (!response.ok) {
    throw new Error(`OTP delivery failed with status ${response.status}.`);
  }
}
