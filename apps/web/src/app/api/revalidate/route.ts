import { webEnv } from "@/shared/lib/env.server";
import { webLogger } from "@/shared/lib/logging";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

const handler = createRevalidateHandler({
  logger: webLogger("revalidate"),
  secret: webEnv.revalidationSecret,
});

export const POST = handler;
// The handler answers 405 for every method other than POST.
export const GET = handler;
