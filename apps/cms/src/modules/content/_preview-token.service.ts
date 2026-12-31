import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

import * as z from "zod";

const LIFETIME_MS = 60 * 60 * 1_000;
const STEP_MS = 5 * 60 * 1_000;
// A new meaning of the payload gets a new version and a new purpose, and every older token stops at once.
const KEY_PURPOSE = "home-page-preview:v1";

const payloadSchema = z.strictObject({ expiresAt: z.number().int(), v: z.literal(1), });

/** The key is derived for this purpose only, so no other value that `PAYLOAD_SECRET` signs passes as a preview token. */
function sign(secret: string, body: string): Buffer {
  const key = Buffer.from(hkdfSync("sha256", secret, "", KEY_PURPOSE, 32));

  return createHmac("sha256", key).update(body).digest();
}

function readPayload(body: string) {
  try {
    return payloadSchema.safeParse(JSON.parse(Buffer.from(body, "base64url").toString("utf8"))).data ?? null;
  } catch {
    // Only the CMS signs a body, so this text was never one of its payloads.
    return null;
  }
}

/**
 * The key to the draft of the home page, for at most one hour. The time is rounded down to a step of five minutes: the
 * panel asks for the address after every save, and a new address loads the whole preview again.
 */
export function createPreviewToken({ now, secret }: { now: number; secret: string }): string {
  const expiresAt = Math.floor(now / STEP_MS) * STEP_MS + LIFETIME_MS;
  const body = Buffer.from(JSON.stringify({ expiresAt, v: 1, } satisfies z.input<typeof payloadSchema>)).toString("base64url");

  return `${body}.${sign(secret, body).toString("base64url")}`;
}

/** Whether the CMS made this token within the last hour. The signature is checked before the content is read. */
export function isPreviewToken({ now, secret, token }: { now: number; secret: string; token: string }): boolean {
  const [body = "", signature = "", ...rest] = token.split(".");
  const actual = Buffer.from(signature, "base64url");
  const expected = sign(secret, body);

  if (rest.length > 0 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
  const payload = readPayload(body);

  return payload !== null && now < payload.expiresAt && payload.expiresAt <= now + LIFETIME_MS + STEP_MS;
}
