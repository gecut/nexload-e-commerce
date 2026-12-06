import { createRevalidator } from "@nexload-sdk/payload-revalidate";

import { cmsEnv } from "../../shared/lib/env.constants";
import { currentCmsLogger } from "../../shared/lib/logging.service";

/**
 * The single CMS revalidator. Hooks enqueue tags per transaction and post the
 * signed batch to the web receiver after the transaction commits.
 */
export const revalidator = createRevalidator({
  logger: currentCmsLogger("revalidate",),
  secret: cmsEnv.webRevalidationSecret,
  url: cmsEnv.webUrl,
},);
