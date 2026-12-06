import { webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

export const contentRevalidateHandler = createRevalidateHandler({
  logger: webLogger("revalidate"),
  secret: webEnv.revalidationSecret,
});
