import { apiEnv } from "../../../lib/env";

const REQUEST_URL = "https://gateway.zibal.ir/v1/request";
const VERIFY_URL = "https://gateway.zibal.ir/v1/verify";

type ZibalResponse = Record<string, unknown>;

function requiredMerchant (): string {
  if (apiEnv.zibalMerchantId) return apiEnv.zibalMerchantId;
  if (apiEnv.nodeEnv !== "production") return "zibal";
  throw new Error("ZIBAL_MERCHANT_ID is required in production.");
}

async function postZibal (
  url: string, payload: Record<string, unknown>
): Promise<ZibalResponse> {
  const response = await fetch(
    url, {
      body: JSON.stringify(payload),
      headers: { "content-type": "application/json", },
      method: "POST",
      signal: AbortSignal.timeout(8_000),
    }
  );
  if (!response.ok) {
    throw new Error(`Zibal request failed with status ${response.status}.`);
  }
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Zibal returned an invalid response.");
  }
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

export async function createZibalPayment (input: {
  amount: number
  orderId: string | number
}): Promise<{ redirectUrl: string, trackId: string }> {
  const data = await postZibal(
    REQUEST_URL, {
      amount: input.amount,
      callbackUrl: apiEnv.paymentCallbackUrl,
      merchant: requiredMerchant(),
      orderId: String(input.orderId),
    }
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
}

export async function verifyZibalPayment (trackId: string): Promise<{
  amount: number
  providerData: ZibalResponse
  succeeded: boolean
}> {
  const numericTrackId = Number(trackId);
  if (!Number.isSafeInteger(numericTrackId) || numericTrackId < 1) {
    throw new Error("Invalid Zibal track ID.");
  }
  const data = await postZibal(
    VERIFY_URL, {
      merchant: requiredMerchant(),
      trackId: numericTrackId,
    }
  );
  const result = integerField(
    data, "result"
  );
  const amount = integerField(
    data, "amount"
  );
  return { amount, providerData: data, succeeded: result === 100, };
}
