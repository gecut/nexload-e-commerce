import { webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

const handler = createRevalidateHandler({
  logger: webLogger("revalidate"),
  secret: webEnv.revalidationSecret,
});

export const POST = handler;
// The handler answers 405 for every method other than POST.
export const GET = handler;
