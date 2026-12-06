import { webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

type RevalidateHandler = ReturnType<typeof createRevalidateHandler>;

let handler: RevalidateHandler | undefined;

// Built on the first request, not at import: the content door is imported by every page, and a bad secret must only break /api/revalidate.
export const contentRevalidateHandler: RevalidateHandler = (request) => {
  handler ??= createRevalidateHandler({
    logger: webLogger("revalidate"),
    secret: webEnv.revalidationSecret,
  });

  return handler(request);
};
