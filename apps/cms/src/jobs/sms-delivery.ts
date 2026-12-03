import { writeCmsError, writeCmsTrace } from "../lib/logging";

type SmsDeliveryInput = {
  authorization: string
  idempotencyKey: string
  phone: string
  template: string
  url: string
  variables: Record<string, string>
};

type SmsDeliveryResult = { providerReference: string | null };

function smsDeliveryUrl(rawUrl: string): URL {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("SMS_DELIVERY_URL_INVALID");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("SMS_DELIVERY_URL_INVALID");
  }

  return url;
}

export async function sendSmsDelivery(
  input: SmsDeliveryInput,
  fetchImplementation: typeof fetch = fetch,
): Promise<SmsDeliveryResult> {
  const startedAt = Date.now();

  try {
    const url = smsDeliveryUrl(input.url);
    const response = await fetchImplementation(url, {
      body: JSON.stringify({
        idempotencyKey: input.idempotencyKey,
        phone: input.phone,
        template: input.template,
        variables: input.variables,
      }),
      headers: {
        ...(input.authorization
          ? { authorization: input.authorization, }
          : {}),
        "content-type": "application/json",
      },
      method: "POST",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const httpError = new Error(`SMS_DELIVERY_HTTP_${response.status}`);
      Object.assign(httpError, { status: response.status, });
      throw httpError;
    }
    writeCmsTrace(
      {
        component: "provider",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "cms.provider",
        operation: "notifications.sms",
        status: response.status,
      },
      "SMS delivery completed",
    );
    const providerReference = response.headers.get("x-provider-reference");

    return {
      providerReference: providerReference
        ? providerReference.slice(0, 500)
        : null,
    };
  } catch (error) {
    writeCmsError(
      {
        component: "provider",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "cms.provider",
        operation: "notifications.sms",
      },
      error,
      "SMS delivery failed",
    );
    if (error instanceof Error && error.message === "SMS_DELIVERY_URL_INVALID") {
      throw error;
    }
    if (error instanceof Error && /^SMS_DELIVERY_HTTP_\d+$/u.test(error.message)) {
      throw error;
    }
    throw new Error(
      "SMS_DELIVERY_NETWORK_ERROR", { cause: error, }
    );
  }
}
