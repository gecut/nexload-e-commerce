import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const env = createEnv({
  client: {
    NEXT_PUBLIC_API_URL: z.url().default("http://localhost:3002/rpc"),
  },
  // An empty build arg must fall back to the default instead of failing as a URL.
  emptyStringAsUndefined: true,
  // Next.js inlines NEXT_PUBLIC_* only through a literal property access.
  runtimeEnv: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
});

export const clientEnv = {
  apiUrl: env.NEXT_PUBLIC_API_URL,
};
