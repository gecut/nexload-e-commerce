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
  const url = smsDeliveryUrl(input.url);
  let response: Response;
  try {
    response = await fetchImplementation(url, {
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
  } catch (error) {
    if (error instanceof Error && error.message === "SMS_DELIVERY_URL_INVALID") {
      throw error;
    }
    throw new Error("SMS_DELIVERY_NETWORK_ERROR");
  }
  if (!response.ok) throw new Error(`SMS_DELIVERY_HTTP_${response.status}`);
  const providerReference = response.headers.get("x-provider-reference");
  return {
    providerReference: providerReference
      ? providerReference.slice(0, 500)
      : null,
  };
}
