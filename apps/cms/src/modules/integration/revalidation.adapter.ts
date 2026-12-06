import { cmsEnv, currentCmsLogger } from "@/shared/lib";
import { createRevalidator } from "@nexload-sdk/payload-revalidate";

/**
 * The single CMS revalidator. Hooks enqueue tags per transaction and post the
 * signed batch to the web receiver after the transaction commits.
 */
export const revalidator = createRevalidator({
  logger: currentCmsLogger("revalidate",),
  secret: cmsEnv.webRevalidationSecret,
  url: cmsEnv.webUrl,
},);
