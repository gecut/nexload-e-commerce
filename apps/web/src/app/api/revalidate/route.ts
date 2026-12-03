import { createServiceLogger } from "@repo/observability";

import { webEnv } from "@/shared/lib/env.server";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

const handler = createRevalidateHandler({
  logger: createServiceLogger("web", "revalidate"),
  secret: webEnv.revalidationSecret,
});

export const POST = handler;
// The handler answers 405 for every method other than POST.
export const GET = handler;
