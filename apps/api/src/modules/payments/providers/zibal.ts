import { apiEnv } from "../../../lib/env";
import { logApiError, logApiTrace } from "../../../lib/logging";

const REQUEST_URL = "https://gateway.zibal.ir/v1/request";
const VERIFY_URL = "https://gateway.zibal.ir/v1/verify";

type ZibalResponse = Record<string, unknown>;

function requiredMerchant (): string {
  if (apiEnv.zibalMerchantId) return apiEnv.zibalMerchantId;
  if (apiEnv.nodeEnv !== "production") return "zibal";
  throw new Error("ZIBAL_MERCHANT_ID is required in production.");
}

async function postZibal (
  url: string, payload: Record<string, unknown>, operation: string
): Promise<ZibalResponse> {
  const startedAt = Date.now();
  const response = await fetch(
    url, {
      body: JSON.stringify(payload),
      headers: { "content-type": "application/json", },
      method: "POST",
      signal: AbortSignal.timeout(8_000),
    }
  );

  if (!response.ok) {
    const httpError = new Error(`Zibal request failed with status ${response.status}.`);
    Object.assign(
      httpError, { status: response.status, }
    );
    throw httpError;
  }
  const data: unknown = await response.json();

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Zibal returned an invalid response.");
  }
  logApiTrace(
    {
      component: "zibal",
      durationMs: Math.max(
        0, Date.now() - startedAt
      ),
      event: "api.provider",
      operation,
      provider: "zibal",
      status: response.status,
    }, "Zibal request completed"
  );

  return data as ZibalResponse;
}

function integerField (
  data: ZibalResponse, key: string
): number {
  const value = data[key];

  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new Error(`Zibal response is missing ${key}.`);
  }

  return value;
}

/**
 * Initiates a payment request with Zibal gateway.
 * @param input.amount The order amount in Iranian Rials (IRR)
 * @param input.orderId The order identifier
 */
export async function createZibalPayment (input: {
  amount: number
  orderId: string | number
}): Promise<{ redirectUrl: string, trackId: string }> {
  const startedAt = Date.now();

  try {
    const data = await postZibal(
      REQUEST_URL, {
        amount: input.amount,
        callbackUrl: apiEnv.paymentCallbackUrl,
        merchant: requiredMerchant(),
        orderId: String(input.orderId),
      }, "payments.request"
    );
    const result = integerField(
      data, "result"
    );
    const trackId = integerField(
      data, "trackId"
    );

    if (result !== 100) throw new Error(`Zibal rejected payment creation (${result}).`);

    return {
      redirectUrl: `https://gateway.zibal.ir/start/${trackId}`,
      trackId: String(trackId),
    };
  } catch (error) {
    logApiError(
      {
        component: "zibal",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "api.provider",
        operation: "payments.request",
        provider: "zibal",
      }, error, "Zibal payment creation failed"
    );
    throw error;
  }
}

// Zibal verify result codes (docs/operations/PAYMENTS.md): 100 verified now, 201 already verified.
const ZIBAL_VERIFIED = 100;
const ZIBAL_ALREADY_VERIFIED = 201;

/**
 * Reads a Zibal verify response as a state. An uncaptured answer (for example 202) is a
 * state, not an error; a captured answer without a safe-integer amount cannot be trusted.
 */
export function interpretZibalVerify (data: ZibalResponse): {
  amountInRial: number | null
  captured: boolean
} {
  const result = integerField(
    data, "result"
  );
  const captured = result === ZIBAL_VERIFIED || result === ZIBAL_ALREADY_VERIFIED;
  const rawAmount = data.amount;
  const amountInRial = typeof rawAmount === "number" && Number.isSafeInteger(rawAmount)
    ? rawAmount
    : null;

  if (captured && amountInRial === null) throw new Error("ZIBAL_CAPTURED_WITHOUT_AMOUNT");

  return { amountInRial, captured, };
}

export async function verifyZibalPayment (trackId: string): Promise<{
  amountInRial: number | null
  captured: boolean
  providerData: ZibalResponse
}> {
  const startedAt = Date.now();

  try {
    const numericTrackId = Number(trackId);

    if (!Number.isSafeInteger(numericTrackId) || numericTrackId < 1) {
      throw new Error("Invalid Zibal track ID.");
    }
    const data = await postZibal(
      VERIFY_URL, {
        merchant: requiredMerchant(),
        trackId: numericTrackId,
      }, "payments.verify"
    );

    return { ...interpretZibalVerify(data), providerData: data, };
  } catch (error) {
    logApiError(
      {
        component: "zibal",
        durationMs: Math.max(
          0, Date.now() - startedAt
        ),
        event: "api.provider",
        operation: "payments.verify",
        provider: "zibal",
      }, error, "Zibal payment verification failed"
    );
    throw error;
  }
}
