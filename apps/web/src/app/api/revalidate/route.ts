import { createHmac, timingSafeEqual } from "node:crypto";

import { cacheInvalidationEventSchema } from "@repo/contracts/cms";
import { revalidateTag } from "next/cache";

import { webEnv } from "@/shared/lib/env.server";
import {
  logWebError,
  logWebTrace,
  safePath,
  webTraceId,
} from "@/shared/lib/logging";

const replayCache = new Map<string, number>();
const MAX_AGE_SECONDS = 60;

function matches(actual: string, expected: string) {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const traceId = webTraceId(request.headers);
  const body = await request.text();
  const timestamp = request.headers.get("x-invalidation-timestamp");
  const nonce = request.headers.get("x-invalidation-nonce");
  const signature = request.headers.get("x-invalidation-signature");

  if (!timestamp || !nonce || !signature) {
    return Response.json({ error: "امضای درخواست ناقص است." }, { status: 401 });
  }
  const now = Math.floor(Date.now() / 1_000);
  const issuedAt = Number(timestamp);

  if (!Number.isInteger(issuedAt) || Math.abs(now - issuedAt) > MAX_AGE_SECONDS) {
    return Response.json({ error: "درخواست منقضی شده است." }, { status: 401 });
  }
  if (replayCache.has(nonce)) {
    return Response.json({ error: "درخواست تکراری است." }, { status: 409 });
  }
  const expected = createHmac("sha256", webEnv.revalidationSecret)
    .update(`${timestamp}.${nonce}.${body}`)
    .digest("base64url");

  if (!matches(signature, expected)) {
    return Response.json({ error: "امضای درخواست معتبر نیست." }, { status: 401 });
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(body);
  } catch {
    return Response.json({ error: "بدنه درخواست JSON معتبر نیست." }, { status: 400 });
  }
  const parsed = cacheInvalidationEventSchema.safeParse(decoded);

  if (!parsed.success) {
    return Response.json({ error: "ساختار رویداد معتبر نیست." }, { status: 400 });
  }

  replayCache.set(nonce, now);
  for (const [key, value] of replayCache) {
    if (now - value > MAX_AGE_SECONDS) replayCache.delete(key);
  }
  const event = parsed.data;
  const tags = new Set(["catalog"]);

  if (event.entity === "product") tags.add("products");
  if (event.slug) tags.add(`${event.entity}:${event.slug}`);
  for (const parent of event.affectedParents) tags.add(parent);
  try {
    for (const tag of tags) revalidateTag(tag, "max");
  } catch (error) {
    logWebError(
      {
        component: "revalidate",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "web.revalidate",
        method: request.method,
        path: safePath(new URL(request.url).pathname),
        traceId,
      },
      error,
      "Web cache revalidation failed",
    );
    throw error;
  }

  logWebTrace(
    {
      component: "revalidate",
      durationMs: Math.max(0, Date.now() - startedAt),
      event: "web.revalidate",
      method: request.method,
      path: safePath(new URL(request.url).pathname),
      status: 200,
      tagCount: tags.size,
      traceId,
    },
    "Web cache revalidation completed",
  );

  return Response.json({ revalidated: [...tags] });
}
