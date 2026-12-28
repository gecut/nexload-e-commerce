import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

import { analyticsSettings } from "./_analytics-settings.util";

const env = createEnv({
  client: {
    NEXT_PUBLIC_API_URL: z.url().default("http://localhost:3002/rpc"),
    NEXT_PUBLIC_UMAMI_URL: z.url({ protocol: /^https?$/ }).optional(),
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: z.uuid().optional(),
  },
  // An empty build arg must fall back to the default instead of failing as a URL.
  emptyStringAsUndefined: true,
  // Next.js inlines NEXT_PUBLIC_* only through a literal property access.
  runtimeEnv: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_UMAMI_URL: process.env.NEXT_PUBLIC_UMAMI_URL,
    NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
  },
});

export const clientEnv = {
  analytics: analyticsSettings(env.NEXT_PUBLIC_UMAMI_URL, env.NEXT_PUBLIC_UMAMI_WEBSITE_ID),
  apiUrl: env.NEXT_PUBLIC_API_URL,
};
