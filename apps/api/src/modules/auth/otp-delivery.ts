import { writeWarn } from "@repo/observability";

import { apiEnv } from "../../lib/env";
import { currentLogger, logApiError, logApiTrace } from "../../lib/logging";

function resolveDeliveryUrl (rawUrl: string): URL | null {
  const value = rawUrl.trim();
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("OTP_DELIVERY_URL must be a valid HTTP(S) URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("OTP_DELIVERY_URL must use HTTP(S).");
  }

  // The example.invalid TLD is reserved and must never be contacted.
  if (url.hostname === "invalid" || url.hostname.endsWith(".invalid")) {
    return null;
  }
  return url;
}

export async function deliverOtp (
  phone: string, code: string
): Promise<void> {
  let deliveryUrl: URL | null;
  try {
    deliveryUrl = resolveDeliveryUrl(apiEnv.otpDeliveryUrl);
  } catch (error) {
    logApiError(
      {
        component: "otp",
        durationMs: 0,
        event: "api.provider",
        operation: "otp.delivery",
      }, error, "OTP delivery configuration is invalid"
    );
    throw error;
  }

  if (!deliveryUrl) {
    if (apiEnv.nodeEnv === "production") {
      const error = new Error("A real OTP_DELIVERY_URL is required in production.");
      logApiError(
        {
          component: "otp",
          durationMs: 0,
          event: "api.provider",
          operation: "otp.delivery",
        }, error, "OTP delivery configuration is missing"
      );
      throw error;
    }
    writeWarn(
      currentLogger("otp"), {
        component: "otp",
        event: "api.otp.disabled",
        service: "api",
      }, "OTP delivery is disabled in this environment"
    );

    // eslint-disable-next-line no-console
    console.log({ code, phone, });
    return;
  }

  const startedAt = Date.now();
  try {
    const response = await fetch(
      deliveryUrl, {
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
      const httpError = new Error(`OTP delivery failed with status ${response.status}.`);
      Object.assign(
        httpError, { status: response.status, }
      );
      throw httpError;
    }
    logApiTrace(
      {
        component: "otp",
        durationMs: Date.now() - startedAt,
        event: "api.provider",
        operation: "otp.delivery",
      }, "OTP delivery completed"
    );
  } catch (error) {
    logApiError(
      {
        component: "otp",
        durationMs: Date.now() - startedAt,
        event: "api.provider",
        operation: "otp.delivery",
      }, error, "OTP delivery failed"
    );
    throw error;
  }
}
