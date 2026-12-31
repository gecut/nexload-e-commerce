import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { cmsEnv, currentCmsLogger } from "@/shared/lib";
import { createRevalidator } from "@nexload-sdk/payload-revalidate";

/** Next.js gives `instrumentation.ts` a copy of this file of its own, and the shutdown there must flush this one. */
const shared = globalThis as { cmsRevalidator?: Revalidator };

/**
 * The single CMS revalidator. Hooks and `enqueue` add tags to the batch of the transaction, and the signed batch goes
 * to the web receiver after the commit.
 */
export const revalidator = (shared.cmsRevalidator ??= createRevalidator({
  logger: currentCmsLogger("revalidate",),
  secret: cmsEnv.webRevalidationSecret,
  url: cmsEnv.webUrl,
},));
