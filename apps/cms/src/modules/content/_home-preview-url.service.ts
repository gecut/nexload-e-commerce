import type { PayloadRequest } from "payload";

import { cmsEnv, isStaff } from "@/shared/lib";

import { createPreviewToken } from "./_preview-token.service";

/** The address of the draft on the storefront, for staff only: whoever has it reads the draft for an hour. */
export function homePreviewUrl({ req }: { req: PayloadRequest }): null | string {
  if (!isStaff(req.user)) return null;
  const url = new URL("/preview/home", cmsEnv.siteUrl);

  url.searchParams.set("token", createPreviewToken({ now: Date.now(), secret: cmsEnv.payloadSecret }));

  return url.toString();
}
